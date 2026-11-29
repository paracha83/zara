# Zara — Cloudflare AI Urdu Voice Assistant

Zara is a React + Vite voice companion deployed on Cloudflare Pages. Its default AI provider is Cloudflare Workers AI through the Pages `AI` binding. When an `OPENAI_API_KEY` is configured, live voice can use OpenAI Realtime over WebRTC; otherwise Zara uses a turn-based Cloudflare voice pipeline.

## Windows desktop installer

Zara can also be packaged as a native Windows desktop app using Tauri 2. The Windows workflow builds a per-user NSIS `.exe` installer and publishes it as a GitHub Release after changes are merged to `main`.

- Install from the latest **Zara Desktop** release in the repository's Releases page.
- In Zara, open **Settings → Desktop & Startup → Launch Zara when I sign in** to opt in to opening the app after you sign in to Windows. The switch is off by default.
- Startup only opens the app window. The microphone and camera remain off until you explicitly enable them.
- For local desktop development: `npm install`, then `npm run tauri -- dev`. To build locally: `npm run tauri -- build --bundles nsis`.

The desktop app calls the hosted Cloudflare Pages API at `https://zara-9vp.pages.dev`. Provider keys stay server-side and are never bundled into the Windows installer.

## Camera awareness and privacy

Camera awareness is optional and off by default. In the live voice screen, choose **Enable Camera Awareness** and grant the operating system's camera permission. A visible camera preview and active indicator appear. When Zara detects a new speech turn, the app can send one reduced-size still image (not a continuous video stream) as context to the configured vision model. With OpenAI Realtime enabled, the still goes through the Realtime session; in Cloudflare mode, it is analyzed by Moondream through `/api/ai-vision`. Camera tracks are stopped when you turn the feature off or stop the voice session.

## Cloudflare Workers AI (default)

Configure the Cloudflare Pages project with an `AI` binding for **both Production and Preview**. The `AI` binding is used server-side by these routes:

- Chat, memory reflection, round-table, and code generation: `@cf/google/gemma-4-26b-a4b-it`.
- Camera understanding (opt-in snapshots only): `@cf/moondream/moondream3.1-9B-A2B`.
- Image generation: `@cf/black-forest-labs/flux-2-klein-9b`.
- Speech recognition for turn-based voice: `@cf/openai/whisper`.
- English text-to-speech: `@cf/deepgram/aura-1`.

With no OpenAI key, Zara records a speech segment locally, stops it after a pause, sends the audio for transcription, gets a Gemma response, and speaks it. Urdu/mixed-language output uses the browser's installed speech synthesis voice when available. This is a turn-based fallback, not a full-duplex Realtime voice stream.

## Optional OpenAI Realtime and web search

Add `OPENAI_API_KEY` in Cloudflare Dashboard → Workers & Pages → `zara` → Settings → Variables and Secrets → Add → Secret. Configure it for **Production and Preview**. Do not put it in a `VITE_*` variable, GitHub source, or browser code.

When configured:
- `/api/live-token` creates a short-lived Realtime client secret.
- Voice uses model `gpt-realtime-2.1-mini` over WebRTC.
- Live web search is available through the hosted OpenAI web-search tool.

The browser never receives the standard API key. The Cloudflare Workers AI path remains available for ordinary chat, code, image, speech recognition and vision requests.

Optional:
- `GEMINI_API_KEY` for legacy provider fallback (including Urdu cloud TTS when configured).
- `SUPABASE_URL` and `SUPABASE_ANON_KEY` for server-side Supabase JWT validation.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for browser Supabase.
- `ALLOWED_ORIGIN` for extra trusted origins.

Provider configuration can be inspected at `/api/health`. It reports whether the AI binding and optional providers are configured; it does not expose keys.

## Web search

When the user's Web Search skill is enabled, Zara can call `search_web`. Cloudflare sends a Responses API request to `gpt-6.2-astra` with the hosted `web_search` tool and returns cited source URLs. This is an internet search integration, not a Chrome extension API.

## Configuration

No external model key is required for the default Cloudflare Workers AI mode. Enable the `AI` binding in both Production and Preview.

Optional:
- `OPENAI_API_KEY` (Cloudflare Pages secret, Production and Preview) enables full-duplex OpenAI Realtime voice and live web search. Without it, voice uses the turn-based Cloudflare pipeline.
- `GEMINI_API_KEY` enables the legacy provider fallback and optional Urdu cloud TTS. Without it, Urdu/mixed speech uses the browser's installed speech-synthesis voice.
- `SUPABASE_URL` and `SUPABASE_ANON_KEY` enable server-side Supabase JWT validation.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` configure browser Supabase.
- `ALLOWED_ORIGIN` adds extra trusted origins.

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

After a successful Windows desktop build on `main`, the `Zara Live Smoke` workflow waits for the matching Cloudflare Pages commit and checks the production homepage, health metadata, origin protection, Gemma chat, Aura English TTS, Whisper transcription, Moondream vision, and FLUX image generation. These live checks call real AI models and consume account usage. When Supabase JWT validation is enabled, configure a dedicated test token as the `ZARA_SMOKE_BEARER_TOKEN` GitHub Actions secret.

Chrome asks for microphone permission when the app requests it over HTTPS. A normal website opened in Chrome does not automatically gain access to other tabs, websites, bookmarks, or desktop apps. Those actions need a user-approved extension with explicit permissions or a dedicated browser-control backend.
