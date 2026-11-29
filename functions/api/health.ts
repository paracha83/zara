import type { Env } from "./_auth";

export const onRequestGet = ({ env }: { env: Env }) =>
  Response.json({
    ok: true,
    service: "Zara AI API",
    deployment: "Cloudflare Pages Functions",
    ready: Boolean(env.GEMINI_API_KEY),
    missingConfiguration: env.GEMINI_API_KEY ? [] : ["GEMINI_API_KEY"],
    models: {
      live: "gemini-3.8-live",
      text: "gemini-3.5-flash-lite",
      thinking: "gemini-3.8-flash",
      tts: "gemini-3.1-flash-tts-preview",
      image: "gemini-3.1-flash-lite-image",
    },
  }, { headers: { "Cache-Control": "no-store" } });
