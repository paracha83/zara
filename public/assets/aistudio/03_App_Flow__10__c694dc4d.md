# 03_App_Flow.md — VOXA: User & Admin Experience

Page names = Stitch screen names. UI: `VOXA_UI_Stitch.zip`.

## 1. Route Map
| # | Stitch screen | Route | Access |
|---|---------------|-------|--------|
| 1 | Landing / Welcome | `/` | Public |
| 2 | Sign Up | `/onboarding/signup` | Public |
| 3 | Choose Voice | `/onboarding/voice` | User (onboarding) |
| 4 | Choose Look | `/onboarding/look` | User (onboarding) |
| 5 | Name Your Assistant | `/onboarding/name` | User (onboarding) |
| 6 | Personality & Age | `/onboarding/persona` | User (onboarding) |
| 7 | What It Calls You | `/onboarding/nickname` | User (onboarding) |
| 8 | Intro (Speaking) | `/onboarding/intro` | User (onboarding) |
| 9 | Personal Quiz | `/onboarding/quiz` | User (onboarding) |
| 10 | Main Voice Home | `/app` | User |
| 11 | Memory Panel | `/app/memory` | User |
| 12 | Skills Panel | `/app/skills` | User |
| 13 | Character Manager | `/app/characters` | User |
| 14 | Settings | `/app/settings` | User |
| 15 | Round-Table Mode | `/app/roundtable` | User |
Panels 11, 12, 13, 14 open as slide-over panels on top of Main Voice Home (own routes so they are linkable and the back button works). Unknown route → redirect to `/`.

## 2. Auth Flow
1. Sign Up: user enters name, WhatsApp number (country selector, default PK +92), email, taps CONTINUE. Under the button: "By continuing you confirm you are 18 or older."
2. App sends email OTP; a 6-digit code field appears in the same bracket-input style. Errors: invalid/expired code, rate limited.
3. On success → `profiles` upsert (`display_name`, `whatsapp_number`) → `/onboarding/voice` (progress 3/9).
4. "Already have an account? Sign in" and landing "Sign in": email → OTP → `/app` if `onboarding_completed`, else resume at `onboarding_step`.
5. Sign out in Settings → `/`.

## 3. Onboarding Flow (9-segment progress)
| Step | Screen | User action | Saved to | Next |
|------|--------|-------------|----------|------|
| 1 | Landing | Get Started | — | Sign Up |
| 2 | Sign Up | name, WhatsApp, email, OTP | `profiles` | Choose Voice |
| 3 | Choose Voice | pick Female/Male card, pick voice chip, Preview, CHOOSE THIS VOICE | draft character `gender`, `voice_name` | Choose Look |
| 4 | Choose Look | carousel (Short bob / Wavy hair / Straight hair), CHOOSE THIS LOOK | `look_id` | Name |
| 5 | Name Your Assistant | type name (default suggestion "Zara") → CONTINUE WITH {NAME} | `characters.name` | Persona |
| 5 | Personality & Age | age chip 21/24/27/31/other (≥18), vibe chip | `age`, `vibe` | Nickname |
| 5 | What It Calls You | chip (user's name, "Boss", "Dost") or custom → DONE | `profiles.calls_user_by` | Intro |
| 6 | Intro | assistant speaks (TTS) with karaoke captions; Skip | — | Quiz |
| 7 | Personal Quiz | 3 questions, one choice each, NEXT; BACK allowed | `profiles.quiz_answers` | Step 8 |
| 8 | (reuses Intro layout) | microphone permission prompt | — | Step 9 |
| 9 | (reuses Intro layout) | "Ready" line, auto-continue | `onboarding_completed = true` | `/app` |
`profiles.onboarding_step` is updated after each step so refresh/resume works. The first character is created at step 5 (when name is confirmed) and set `is_active = true`. BACK on any step returns to the previous one with values preserved.

Quiz questions (exact): (1) "When do you most wish someone was there?" — Late at night / After a long day / When something good happens / When things go wrong. (2) "How often do you say 'I'm fine' when you are not?" — Almost every day / Often / Sometimes / Almost never. (3) Third question to be authored by the assistant dev in the same style (example: "What helps you most when you're stressed?" — Someone to listen / Practical advice / A distraction / Quiet company). Answers only tune the assistant's *tone*; never shown as diagnosis.

## 4. Main Voice Home (`/app`)
- Header: logo, active character name, emotion chip, **Male | Female | Auto** toggle (on mobile too), music toggle.
- Hologram + HUD ring, 4 hex tabs (Memory → `/app/memory`, Skills → `/app/skills`, Character → `/app/characters`, Setting → `/app/settings`).
- Mic button: tap to start/stop session. States: idle → connecting → Listening → Thinking → Speaking (barge-in interrupts). Transcript panel (collapsible on mobile) with text input fallback.
- Gender toggle change: reconnect flow (PRD §3.2); toast "Voice switched to {voice}".
- Error states: mic permission denied (instructions), network lost (auto-retry then "Reconnect" button), daily limit reached (friendly message), AI error (retry).
- Loading: skeleton hologram + "Connecting…". Empty transcript: "Say something, or type below."
- Round-Table entry: button in Character panel and header menu → `/app/roundtable`.

## 5. Panels
**Memory (`/app/memory`):** sections "What I know about you" (cards), "Recent conversations" (timeline), search; actions Add memory (modal), edit, delete, Clear all (confirm). Empty state: "Nothing remembered yet."
**Skills (`/app/skills`):** skill cards with toggle; "+ Add skill" opens catalog list; Updates card appears only if any `skills.version > user_skills.approved_version` → Review & approve → sets `approved_version`. Web Development shows "Open last preview" when a `generated_items` code exists.
**Character Manager (`/app/characters`):** list (system + own) with "+ New character"; selecting opens form (Name, Gender, Voice (filtered) + Preview, Language Style, Personality, Speaking Speed, Emotions). Save, Delete (confirm; cannot delete last character or system ones). APPLY TO ALL: confirm dialog listing what changes → updates all owned characters; sub-checkbox also overrides gender+voice. "Set active" button. Changing the active character reconnects voice.
**Settings (`/app/settings`):** groups per PRD §3.7; every change saves instantly with toast; Delete account requires typing "DELETE".

## 6. Round-Table (`/app/roundtable`)
Select 2–4 characters (default: all up to 4) → start. Speaking character enlarged with halo + waveform; others dimmed. Shared transcript with coloured speaker names. Mic button: user speaks/types, then characters respond in turn. Toggle Auto/Manual next speaker. Exit → `/app`.

## 7. Admin Flow (no UI in v1)
Admin manages via Supabase dashboard/ChatGPT: insert system characters (`is_system = true`, `owner_id` null), add/update `skills` rows (bump `version`), change `app_config` models. Admin is identified by a row in `user_roles`.

## 8. State Matrix (every data screen)
Loading (skeleton/spinner in cyan), Empty (friendly line + action), Error (red-coral text + Retry), Success (toast). Offline banner on network loss.
