# Zara — OpenAI Realtime Urdu Voice Assistant

Zara is a React + Vite voice companion deployed on Cloudflare Pages. Live voice uses OpenAI Realtime over browser WebRTC and a short-lived client secret minted by a Cloudflare Pages Function.

## Windows desktop installer

Zara can also be packaged as a native Windows desktop app using Tauri 2. The Windows workflow builds a per-user NSIS `.exe` installer and publishes it as a GitHub Release after changes are merged to `main`.

- Install from the latest **Zara Desktop** release in the repository's Releases page.
- In Zara, open **Settings → Desktop & Startup → Launch Zara when I sign in** to opt in to opening the app after you sign in to Windows. The switch is off by default.
- Startup only opens the app window. The microphone and camera remain off until you explicitly enable them.
- For local desktop development: `npm install`, then `npm run tauri -- dev`. To build locally: `npm run tauri -- build --bundles nsis`.

The desktop app calls the hosted Cloudflare Pages API at `https://zara-9vp.pages.dev`. Keep `OPENAI_API_KEY` only as a Cloudflare Pages secret; it is never bundled into the Windows installer.

## Camera awareness and privacy

Camera awareness is optional and off by default. In the live voice screen, choose **Enable Camera Awareness** and grant the operating system's camera permission. A visible camera preview and active indicator appear. When Zara detects a new speech turn, the app can send one reduced-size still image (not a continuous video stream) as context to the OpenAI Realtime session. Camera tracks are stopped when you turn the feature off or stop the voice session. The feature requires the OpenAI Realtime service and a configured `OPENAI_API_KEY`.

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
