import { corsHeaders, isAllowedOrigin, verifySupabaseJwt, type Env } from "./_auth";
import { incrementUsageCounter } from "./_usage";

const RATIOS = new Set(["1:1", "3:4", "4:3", "9:16", "16:9"]);

export const onRequestOptions = ({ request, env }: { request: Request; env: Env }) =>
  new Response(null, { status: 204, headers: corsHeaders(env, request.headers.get("Origin"), request.url) });

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  const headers = corsHeaders(env, request.headers.get("Origin"), request.url);
  if (!isAllowedOrigin(request, env)) {
    return Response.json({ error: "Origin is not allowed." }, { status: 403, headers });
  }
  const user = await verifySupabaseJwt(request, env);
  if (env.SUPABASE_URL && !user) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers });
  }
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > 20_000) {
    return Response.json({ error: "Image request is too large." }, { status: 413, headers });
  }
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const prompt = String(body?.prompt || "").trim();
  if (!prompt) {
    return Response.json({ error: "Prompt is required for image generation." }, { status: 400, headers });
  }
  if (prompt.length > 8_000) {
    return Response.json({ error: "Image prompt is too long." }, { status: 413, headers });
  }
  const usage = await incrementUsageCounter(env, request, "images");
  if (!usage.allowed) {
    return Response.json({ error: "Image generation limit reached. Please try again shortly." }, {
      status: 429,
      headers: { ...headers, "Retry-After": String(usage.retryAfter) },
    });
  }
  const ratio = RATIOS.has(String(body?.aspectRatio || "1:1")) ? String(body?.aspectRatio || "1:1") : "1:1";
  const style = String(body?.style || "").trim().slice(0, 500);
  if (env.AI) {
    const dimensions: Record<string, { width: number; height: number }> = {
      "1:1": { width: 1024, height: 1024 },
      "3:4": { width: 768, height: 1024 },
      "4:3": { width: 1024, height: 768 },
      "9:16": { width: 576, height: 1024 },
      "16:9": { width: 1024, height: 576 },
    };
    try {
      const size = dimensions[ratio] || dimensions["1:1"];
      const form = new FormData();
      form.set("prompt", style ? prompt + "\nStyle: " + style : prompt);
      form.set("width", String(size.width));
      form.set("height", String(size.height));
      const multipart = new Response(form);
      const result = await env.AI.run("@cf/black-forest-labs/flux-2-klein-9b", {
        multipart: {
          body: multipart.body,
          contentType: multipart.headers.get("content-type") || "multipart/form-data",
        },
      });
      const image = typeof result === "string"
        ? result
        : String(result?.image || result?.result?.image || "");
      if (!image) {
        return Response.json({ error: "Cloudflare image model returned no image data." }, { status: 502, headers });
      }
      return Response.json({
        imageDataUrl: "data:image/png;base64," + image,
        caption: String(result?.caption || ""),
        modelUsed: "@cf/black-forest-labs/flux-2-klein-9b",
      }, { headers });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Cloudflare image generation failed.";
      return Response.json({ error: message }, { status: 502, headers });
    }
  }
  if (!env.GEMINI_API_KEY) {
    return Response.json({ error: "Image generation is not configured. Enable the Cloudflare AI binding or add GEMINI_API_KEY as a fallback secret." }, { status: 503, headers });
  }
  const baseUrl = (env.CF_AI_GATEWAY_BASE_URL || "https://generativelanguage.googleapis.com/v1beta").replace(/\/+$/, "");
  try {
    const upstream = await fetch(baseUrl + "/models/gemini-3.1-flash-lite-image:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: style ? prompt + "\nStyle: " + style : prompt }] }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
          imageConfig: { aspectRatio: ratio },
        },
      }),
      signal: AbortSignal.timeout(60_000),
    });
    const data = await upstream.json().catch(() => ({})) as any;
    if (!upstream.ok) {
      return Response.json({ error: data?.error?.message || "Image generation failed." }, { status: upstream.status, headers });
    }
    let imageDataUrl = "";
    let caption = "";
    for (const part of data?.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType || "image/png";
        imageDataUrl = "data:" + mime + ";base64," + part.inlineData.data;
      } else if (part.text) {
        caption += part.text;
      }
    }
    if (!imageDataUrl) {
      return Response.json({ error: "Image model returned no image data." }, { status: 502, headers });
    }
    return Response.json({ imageDataUrl, caption }, { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Image request failed.";
    const timeout = message.toLowerCase().includes("timeout");
    return Response.json({ error: timeout ? "Image generation timed out." : message }, { status: timeout ? 504 : 502, headers });
  }
};
