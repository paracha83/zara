# Zara — OpenAI Realtime Urdu Voice Assistant

Zara is a React + Vite voice companion deployed on Cloudflare Pages. Live voice uses OpenAI Realtime over browser WebRTC and a short-lived client secret minted by a Cloudflare Pages Function.

## Required Cloudflare secret for voice

Add `OPENAI_API_KEY` in Cloudflare Dashboard → Workers & Pages → `zara` → Settings → Variables and Secrets → Add → Secret. Configure it for **Production and Preview**. Do not put it in a `VITE_*` variable, GitHub source, or browser code.

The old `GEMINI_API_KEY` is not needed for the live voice route. Some legacy text, image, code, and stand-alone TTS endpoints still use Gemini until migrated.

## OpenAI live voice

- Model: `gpt-realtime-2.1-mini`
- Browser transport: WebRTC microphone and remote audio tracks.
- Authentication: `/api/live-token` uses the Cloudflare-only `OPENAI_API_KEY` to create an ephemeral Realtime client secret. The browser never receives the standard API key.
- Urdu: instructions prioritize natural Pakistani Urdu, Roman Urdu, and English. Input transcription is set to `gpt-live-transcribe` with Urdu guidance.
- Voice choices: female-style group `coral`, `shimmer`, `marin`, `sage`; male-style group `ash`, `echo`, `cedar`, `verse`. OpenAI publishes these as voice names, not as guaranteed gender labels; the groups are app-level sound/style presets.

## Web search

When the user's Web Search skill is enabled, Zara can call `search_web`. Cloudflare sends a Responses API request to `gpt-6.2-astra` with the hosted `web_search` tool and returns cited source URLs. This is an internet search integration, not a Chrome extension API.

## Configuration

Required for live voice and web search:
- `OPENAI_API_KEY` (Cloudflare Pages secret, Production and Preview).

Optional:
- `SUPABASE_URL` and `SUPABASE_ANON_KEY` for server-side Supabase JWT validation.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for browser Supabase.
- `ALLOWED_ORIGIN` for extra trusted origins.
- `GEMINI_API_KEY` for legacy text/image/code utilities only.

## Local development

```bash
npm install
cp .env.example .env
# Set OPENAI_API_KEY in .env for live voice
npm run dev
```

## Checks

```bash
npm run lint
npm test
npm run build
```

Chrome asks for microphone permission when the app requests it over HTTPS. A normal website opened in Chrome does not automatically gain access to other tabs, websites, bookmarks, or desktop apps. Those actions need a user-approved extension with explicit permissions or a dedicated browser-control backend.
