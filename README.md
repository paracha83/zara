# Zara — Real-Time Urdu Voice Assistant

Zara is a React + Vite voice companion deployed on Cloudflare Pages. It uses Gemini Live for low-latency two-way voice conversations and Gemini TTS for spoken text replies.

## Required Cloudflare secret

Add `GEMINI_API_KEY` in Cloudflare Dashboard → Workers & Pages → `zara` → Settings → Variables and Secrets → Add → Secret. Configure it for **Production and Preview**. Never commit the API key or expose it in a `VITE_*` variable.

Optional:
- `SUPABASE_URL` and `SUPABASE_ANON_KEY`: validate access tokens when Supabase Auth is enabled.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`: browser Supabase client values.
- `ALLOWED_ORIGIN`: comma-separated extra trusted origins.
- `CF_AI_GATEWAY_BASE_URL`: full Gemini endpoint through Cloudflare AI Gateway. Leave unset to use Google directly.

Without Supabase, the app continues to support its local/demo experience. API calls are same-origin restricted and have best-effort per-isolate usage limits. For account-wide quotas, add Cloudflare Rate Limiting rules or a durable quota store.

## How real-time voice works

1. Browser calls `POST /api/live-token`.
2. The Pages Function verifies the origin and optional Supabase session, checks an IP usage window, and requests a single-use short-lived Gemini ephemeral token.
3. Browser connects directly to Gemini Live using the constrained WebSocket endpoint and that one-use token. The long-lived Gemini API key never reaches the browser.
4. 16 kHz microphone PCM is streamed to Gemini; 24 kHz PCM, transcriptions and tool calls are streamed back.
5. The selected voice is applied when the Live session is configured.

Female voice presets: Kore, Aoede, Leda, Zephyr. Male voice presets: Charon, Puck, Fenrir, Orus. The Live model supports multilingual voice conversation (70 languages); the assistant system prompt directs natural Pakistani Urdu and gender-appropriate Urdu grammar.

## Local development

```bash
npm install
cp .env.example .env
# Set GEMINI_API_KEY in .env
npm run dev
```

## Verification

```bash
npm run lint
npm test
npm run build
```

## Model selection

- Live audio: `gemini-3.8-live`
- Fast text: `gemini-3.5-flash-lite`
- Deep thinking / code generation: `gemini-3.8-flash`
- Text-to-speech: `gemini-3.1-flash-tts-preview`
- Image generation: `gemini-3.1-flash-lite-image`

The TTS endpoint wraps returned 24 kHz PCM audio in a valid WAV container before playback.
