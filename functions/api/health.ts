import type { Env } from "./_auth";

export const onRequestGet = ({ env }: { env: Env }) => Response.json({
  ok: true,
  service: "Zara AI API",
  deployment: "Cloudflare Pages Functions",
  // Keep both field names during the health-schema transition so existing
  // deployment smoke checks and newer clients can read the same build identity.
  deploymentInfo: {
    branch: env.CF_PAGES_BRANCH || null,
    commit: env.CF_PAGES_COMMIT_SHA || null,
    url: env.CF_PAGES_URL || null,
  },
  release: {
    commitSha: env.CF_PAGES_COMMIT_SHA || null,
    branch: env.CF_PAGES_BRANCH || null,
    url: env.CF_PAGES_URL || null,
  },
  auth: {
    required: Boolean(env.SUPABASE_URL),
  },
  ai: {
    provider: env.AI ? "Cloudflare Workers AI" : "not configured",
    configured: Boolean(env.AI),
    textModel: env.AI ? "@cf/google/gemma-4-26b-a4b-it" : null,
    visionModel: env.AI ? "@cf/moondream/moondream3.1-9B-A2B" : null,
    imageModel: env.AI ? "@cf/black-forest-labs/flux-2-klein-9b" : null,
    speechToTextModel: env.AI ? "@cf/openai/whisper" : null,
    englishTtsModel: env.AI ? "@cf/deepgram/aura-1" : null,
  },
  voice: {
    provider: env.OPENAI_API_KEY ? "OpenAI Realtime" : env.AI ? "Cloudflare Workers AI turn-based" : "not configured",
    model: env.OPENAI_API_KEY ? "gpt-realtime-2.1-mini" : env.AI ? "@cf/google/gemma-4-26b-a4b-it" : null,
    configured: Boolean(env.OPENAI_API_KEY || env.AI),
    realtime: Boolean(env.OPENAI_API_KEY),
    turnBasedFallback: Boolean(env.AI),
  },
  optionalProviders: {
    openAiRealtime: Boolean(env.OPENAI_API_KEY),
    geminiFallback: Boolean(env.GEMINI_API_KEY),
    webSearch: Boolean(env.OPENAI_API_KEY),
  },
}, {
  headers: { "Cache-Control": "no-store" },
});
