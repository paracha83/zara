# 06_Implementation_Plan.md — VOXA: Implementation Plan (internal for Google AI Studio)

This is one execution plan for **a single pass**. Read all six files and the Drive Zip `VOXA_UI_Stitch.zip` first. **UI = the Zip's code (see 04). Do not redesign.** Use exact route, component, table and column names from 03/04/05. Build Supabase-ready code, but do not hardcode any keys.

## Build Order
1. **Project setup:** Vite + React + TypeScript + Tailwind (build-time) + React Router + Zustand + TanStack Query + `@supabase/supabase-js`. Add `.env.example`, `.npmrc` (`legacy-peer-deps=true`), `public/_redirects` (`/* /index.html 200`). Only `package-lock.json`; no bun lock files. Add `engines.node >= 20`.
2. **Design system from Zip:** one `tailwind.config.ts` from the Zip's tokens, fonts, global CSS (grid floor, particles, glow), shared components (`HudRing`, `HologramBust`, `StepProgress`, `BracketButton`, `BracketInput`, `Chip`, `OptionCard`, `HexTab`, `Waveform`, `KaraokeText`, `TopBar`, `SlidePanel`, `MusicToggle`). `assets/images.ts` for all images.
3. **Pages from Zip (visual first):** convert all 15 screens (mobile + desktop merged, responsive at 768px) with static data, then verify against the Zip.
4. **Routing & guards:** routes per 03 §1, `AuthGuard`, onboarding resume by `onboarding_step`.
5. **Supabase layer:** `lib/supabase.ts`, typed `database.ts` per 05, `api.ts` per feature. Auth (email OTP) incl. the extra Email field and 18+ microcopy (04 §8.4).
6. **Onboarding logic:** persist each step (03 §3), create first character at name step, voice preview via `/api/ai-tts`, quiz saving, mic permission step, completion.
7. **Characters:** CRUD, gender-filtered voices from `app_config.voices` (with default fallback), Preview, set active, **APPLY TO ALL** (with confirm), system characters read-only/duplicable, `buildSystemPrompt()` with grammar-gender rule.
8. **Voice session:** audio capture/playback, Live API client using ephemeral token from `/api/live-token`, transcript, emotion tool (`set_emotion`), memory tools, barge-in, reconnect on gender/voice/character change with context re-injection. Mobile Male|Female|Auto toggle (04 §8.1).
9. **Panels:** Memory, Skills (catalog, toggles, Updates card with approve), Settings (all groups saved instantly, export data, delete account).
10. **Skills/tools:** web dev (sandboxed iframe preview), image/graphic generation, web search grounding, files upload, reminders (in-app).
11. **Round-Table:** orchestrator + per-line TTS in each character's voice; Auto/Manual; transcript.
12. **Cloudflare Functions:** `functions/api/live-token.ts`, `ai-text.ts`, `ai-image.ts`, `ai-tts.ts` with JWT verification, usage limits, CORS, AI Gateway base URL from env. Use clear TODO comments where Cloudflare AI Gateway specifics need confirmation. **Never expose `GEMINI_API_KEY` in client code**, even if AI Studio's default template does.
13. **Polish:** loading/empty/error/offline states, toasts, reduced motion, accessibility (04 §7), performance (lazy-load pages, memoize audio code).
14. **QA & final checklist.**

## Dependencies
Step 2 before 3; 5 before 6–11; 8 needs 12 (token endpoint); 11 needs 7 and 12.

## Testing Checkpoints
- Every screen visually matches the Zip on mobile (390px) and desktop (1280px).
- Onboarding can be refreshed at any step and resumes correctly.
- Male card shows male voices; Female card shows female voices; Preview plays the chosen voice.
- Changing gender/voice mid-conversation reconnects and the assistant continues the same conversation.
- Hindi/Urdu self-referencing grammar matches character gender.
- APPLY TO ALL updates all owned characters; system characters unchanged.
- Emotion chip updates every assistant turn.
- Memory save/recall works; deleting memory removes it from prompts.
- Round-Table: each character speaks in its own voice, one at a time.
- Generated code runs only inside the sandboxed iframe.
- No API keys in the built bundle (search `dist/` for key patterns).
- `npm run build` succeeds, output in `dist`, refreshing any route does not 404.

## Final Checklist
- [ ] 15 screens × mobile/desktop match the Zip
- [ ] Routes and names exactly as in 03/04
- [ ] Supabase calls use exact table/column names from 05
- [ ] Env vars as in 02 §9, none hardcoded
- [ ] Functions verify JWT and enforce limits
- [ ] `.npmrc`, `_redirects`, `package-lock.json` present; no bun lock
- [ ] README with setup and env var list
- [ ] No prompts to "self-modify" code; upgrades via `app_config` and `skills` only
