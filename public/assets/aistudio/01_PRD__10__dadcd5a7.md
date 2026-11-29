# 01_PRD.md — VOXA: Product Requirements Document

> Project: **VOXA** (working name, user can rename). Type: real-time **voice AI assistant web app** with customizable characters.
> UI source of truth: **`VOXA_UI_Stitch.zip`** (Google Drive). See `04_UI_UX_Design_Brief.md`.
> All six files (01–06) must stay consistent: route names, table/column names, roles, env variables.

## 1. Purpose & Goals
VOXA is a holographic-style voice assistant. The user talks to an AI "character" in real time (Urdu / Hindi / English / mix), can create and edit multiple characters, choose male or female voices, and get real work done through voice (web development, graphic design, image generation, web search, reminders, files).

Goals:
1. Natural, low-latency, emotional voice conversation.
2. Fully user-editable characters (name, gender, voice, personality, language style, speed, emotions) with an **Apply to All** control.
3. A **Round-Table** mode where all characters talk to the user, each in its own voice.
4. Persistent **memory** about the user.
5. Tool-based **skills** that can be added over time (plugin-style), with user-approved updates.
6. Professional, cinematic dark UI exactly as designed in Stitch.

## 2. Target Users & Roles
| Role | Description |
|------|-------------|
| Public visitor | Sees Landing page only. |
| User | Signed-in person who completed (or is completing) onboarding. Full app access to own data. |
| Admin | Manages system characters, skills catalog and `app_config` (model names). **No admin UI in v1** (no Stitch screen exists); admin tasks are done via Supabase dashboard / ChatGPT. Role stored in `user_roles`. |

Users must confirm they are **18+** (one line of small text under the Sign Up button: "By continuing you confirm you are 18 or older."). Persona "age" options start at 18.

## 3. Features (v1)
### 3.1 Onboarding (9-segment progress bar)
Landing → Sign Up (name + WhatsApp number + email for login) → Choose Voice (Male/Female + voice preview) → Choose Look → Name Your Assistant → Personality & Age → What it calls you → Intro (assistant speaks, live captions) → Personal Quiz (3 questions) → Main Voice Home. Details in `03_App_Flow.md`.

### 3.2 Voice Conversation (Main Voice Home)
- Mic button starts a real-time voice session with the active character (Gemini Live API).
- Live waveform, status pill (Listening / Thinking / Speaking), transcript panel with text input fallback.
- **Emotion indicator** (calm, happy, excited, sad, caring, surprised, serious) driven by the assistant each turn.
- Header toggle **Male | Female | Auto** (global voice gender).
- Switching gender/voice **reconnects** the session (Live API voice is fixed per session) and re-injects recent transcript + memory so the conversation continues.

### 3.3 Characters
- Create, edit, delete, activate. Fields: name, gender, voice, look, age (18+), vibe, personality text, language style (Urdu / Hindi / English / Mix), speaking speed, emotions (chips).
- Voice dropdown is **filtered by gender**. Female: Kore, Aoede, Leda, Zephyr. Male: Puck, Charon, Fenrir, Orus (use whichever are available in `app_config.voices`).
- Voice **Preview** button.
- **APPLY TO ALL** toggle: applies global gender/voice to all characters; sub-checkbox "Also override gender and voice for all characters".
- System preset characters (e.g. "Sufi Baba", "Meera") are original characters. **No cloning or imitation of real, named people's voices** (e.g. famous singers). A "Qawwali-inspired, deep, soulful" style is allowed as a personality description only.
- Correct Urdu/Hindi self-grammar by gender (raha/rahi, gaya/gayi, karunga/karungi) is mandatory.

### 3.4 Round-Table Mode
All (or selected) characters take turns speaking to the user, each in its own voice, with a shared live transcript. Turn order: Auto or Manual. Exit returns to Main Voice Home.

### 3.5 Memory
List of what the assistant knows (name, nickname, preferences, important dates, notes), recent conversations, search, add, edit, delete, clear all. The assistant can save/recall memories via tools.

### 3.6 Skills
Cards with toggle: Web Development (code generation + live preview), Graphic Design, Image Generation, Web Search, Files, Reminders. "+ Add skill" lists catalog skills not yet added. **Updates card**: when a skill's version in the catalog is newer than the user's approved version, show "New skills available — Review & approve".

### 3.7 Settings
Voice (global Male/Female/Auto, speed, volume), Listening (push-to-talk, noise filter, wake word = UI toggle only in v1), Language, Emotions intensity, **Auto-updates** toggle ("Keep assistant updated"), Privacy (export data, clear memory, delete account), Music on/off, Account.

### 3.8 Self-Upgrade Policy (important)
The assistant **never modifies its own code or model weights**. "Auto-upgrade" means: (a) model names live in `app_config` and an admin can switch to a newer model without a redeploy; (b) new skills appear in the skills catalog and are enabled after user approval; (c) memory improves personalization over time. The assistant may *suggest* improvements; changes are applied only by a human.

## 4. Business Rules
1. Each user owns their characters, memories, conversations, files and reminders; no cross-user access.
2. System characters (`is_system = true`) are read-only for users; users can duplicate them.
3. Only one character is *active* at a time for Main Voice Home; Round-Table can include several.
4. Gender grammar and voice must match the character's `gender`.
5. Memory save requires either explicit user request or assistant tool call; the user can see and delete everything.
6. Daily usage limits per user per kind (voice minutes, image generations, code generations) via `usage_counters`.
7. Assistant must never claim to be human, and must respond with care if the user expresses distress (encourage reaching out to trusted people/professionals); it must not encourage emotional dependency.

## 5. Non-Functional Requirements
Latency: first audio response ideally < 1.5 s after the user stops speaking. Browser support: latest Chrome, Edge, Safari, Firefox (mic permission required, HTTPS). Responsive mobile + desktop. Accessibility: keyboard navigation, visible focus, `prefers-reduced-motion`, captions for all spoken text. Security: no API keys in frontend; RLS on every table.

## 6. Scope & Exclusions
In scope: everything above. Out of scope for v1: admin UI, push notifications, real WhatsApp messaging (number is stored only), payments/pricing pages, native mobile apps, voice cloning, wake-word detection engine, autonomous self-modifying code.

## 7. Assumptions & Open Decisions (confirm with owner)
1. **Auth** = Supabase email one-time-code (OTP) login. Stitch Sign Up has only name + WhatsApp, so one **email field** is added in the same input style.
2. Stitch has no design for onboarding steps 8–9 of 9: step 8 = microphone permission prompt, step 9 = "ready" transition; both reuse the Intro Speaking layout.
3. Landing page nav items (About, Pricing, Download, Blog, Guide, Contact) are **non-functional anchors** in v1 (only Home, Sign in, Get Started work).
4. Assistant default name in UI mockups is "Zara"; in the real app the name is whatever the user entered at Name Your Assistant.
