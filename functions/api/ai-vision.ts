import { corsHeaders, isAllowedOrigin, verifySupabaseJwt, type Env } from "./_auth";
import { incrementUsageCounter } from "./_usage";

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
  if (!env.AI) {
    return Response.json({ error: "Camera understanding is not configured. Enable the Cloudflare AI binding." }, { status: 503, headers });
  }
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > 2_000_000) {
    return Response.json({ error: "Camera snapshot is too large. Please retry with the camera enabled." }, { status: 413, headers });
  }
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const image = String(body?.imageDataUrl || "");
  const question = String(body?.question || "Describe the visible scene briefly.");
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)) {
    return Response.json({ error: "A JPEG, PNG, or WebP camera snapshot is required." }, { status: 400, headers });
  }
  if (image.length > 1_800_000 || question.length > 1_000) {
    return Response.json({ error: "Camera request exceeds the supported size." }, { status: 413, headers });
  }
  const quota = await incrementUsageCounter(env, request, "vision_calls");
  if (!quota.allowed) {
    return Response.json({ error: "Camera understanding is temporarily rate limited." }, {
      status: 429,
      headers: { ...headers, "Retry-After": String(quota.retryAfter) },
    });
  }
  try {
    const result = await env.AI.run("@cf/moondream/moondream3.1-9B-A2B", {
      task: "query",
      image,
      question: question + " Answer in the same language as the question. Describe only what is clearly visible. Do not identify people or infer sensitive traits.",
      reasoning: false,
      max_tokens: 256,
      stream: false,
    });
    // Workers AI adapters can expose the model payload directly or under
    // a nested result field; normalize both documented answer locations.
    const answerCandidate = result?.answer
      ?? result?.result?.answer
      ?? result?.response?.answer
      ?? result?.caption
      ?? result?.result?.caption
      ?? result?.response?.caption;
    const text = typeof answerCandidate === "string"
      ? answerCandidate.trim()
      : answerCandidate == null ? "" : String(answerCandidate).trim();
    if (!text) {
      const keys = result && typeof result === "object" ? Object.keys(result).join(", ") : typeof result;
      return Response.json({ error: "The camera model returned no description.", details: "Model response fields: " + keys }, { status: 502, headers });
    }
    return Response.json({ text, modelUsed: "@cf/moondream/moondream3.1-9B-A2B" }, { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Camera understanding failed.";
    return Response.json({ error: message }, { status: 502, headers });
  }
};
