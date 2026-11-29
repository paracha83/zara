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
    return Response.json({ error: "Speech recognition is not configured. Enable the Cloudflare AI binding." }, { status: 503, headers });
  }
  const declaredLength = Number(request.headers.get("Content-Length") || 0);
  if (declaredLength > 10_000_000) {
    return Response.json({ error: "Audio is too large. Keep each spoken turn under 15 seconds." }, { status: 413, headers });
  }
  const contentType = (request.headers.get("Content-Type") || "").toLowerCase();
  if (!contentType.startsWith("audio/") && !contentType.includes("octet-stream")) {
    return Response.json({ error: "Upload an audio recording to transcribe." }, { status: 415, headers });
  }
  const audio = new Uint8Array(await request.arrayBuffer());
  if (!audio.byteLength) {
    return Response.json({ error: "Audio recording is empty." }, { status: 400, headers });
  }
  // Whisper's Workers AI binding expects an object containing an array
  // of unsigned audio bytes (not a raw Uint8Array object).
  if (audio.byteLength > 4_000_000) {
    return Response.json({ error: "Audio exceeds the supported 4 MB limit." }, { status: 413, headers });
  }
  const quota = await incrementUsageCounter(env, request, "voice_turns");
  if (!quota.allowed) {
    return Response.json({ error: "Voice turns are temporarily rate limited." }, {
      status: 429,
      headers: { ...headers, "Retry-After": String(quota.retryAfter) },
    });
  }
  try {
    const result = await env.AI.run("@cf/openai/whisper", { audio: Array.from(audio) });
    const text = String(result?.text || result?.transcription || "");
    return Response.json({ text, modelUsed: "@cf/openai/whisper" }, { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Speech recognition failed.";
    return Response.json({ error: message }, { status: 502, headers });
  }
};
