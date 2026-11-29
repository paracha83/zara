# VOXA — Holographic Voice AI Web App

VOXA is a dark-mode holographic voice AI companion built with React, Vite, Tailwind CSS, Express, WebSockets, and the Gemini API (`@google/genai`).

## Environment Variables

Copy `.env.example` to `.env` for local development:

- `GEMINI_API_KEY`: Server-side Gemini API key (configured via AI Studio Secrets or environment). Never expose this to the browser.
- `APP_URL`: Deployed or local app origin URL.
- `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`: Optional Supabase Auth & database configuration. When omitted, VOXA runs with local persistent state and preview OTP verification.
- `SUPABASE_JWT_SECRET`: Optional JWT verification secret for `/functions/api/*` Cloudflare Pages Functions.

## Local Development

```bash
npm install
npm run dev
```

The server starts Express + Vite dev middleware + `/ws/live` WebSocket bridge on `http://localhost:3000`.

## Testing & Verification

```bash
npx --yes tsx --test src/features/characters/voiceCatalog.test.ts src/features/characters/buildSystemPrompt.test.ts src/features/onboarding/steps.test.ts
npm run lint
npm run build
```

## Architecture Highlights

- **15 Responsive Stitch Screens**: Landing, 9-step Onboarding (Sign Up + OTP, Voice, Look, Name, Persona & Age, Nickname, Intro TTS + Karaoke, 3-question Calibration Quiz, Mic Permission, Ready), Main Voice Home, Memory Panel, Skills Panel, Character Manager, Settings, and Round-Table Mode.
- **Gemini Models (Server-side only)**:
  - `gemini-3.8-live` via `/ws/live` for real-time 16kHz PCM audio streaming, 24kHz audio playback, barge-in interruption, and live tool execution (`set_emotion`, `save_memory`, `recall_memory`, `create_reminder`, `generate_code`, `generate_image`).
  - `gemini-4-carbon` (`ThinkingLevel.HIGH`) for Deep Thinking mode and sandboxed HTML/CSS/JS Web Dev generation.
  - `gemini-4-hydrogen` for fast text replies and Google Search grounding.
  - `gemini-3.8-flash-lite-tts` for character voice previews, intro greeting, and Round-Table speech.
  - `gemini-3.1-flash-lite-image` for Image Generation & Graphic Design.
- **Cloudflare Pages Functions**: Reference backend routes are also provided in `/functions/api/` alongside `public/_redirects` for SPA fallback.
