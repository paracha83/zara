# 04_UI_UX_Design_Brief.md — VOXA: UI/UX Design Brief (Stitch-based)

## ⚠️ RULE #1 — READ FIRST
The code inside the Google Drive Zip **`VOXA_UI_Stitch.zip`** is the **single source of truth for the UI**. Use that code. **Do NOT create a new design.** Do NOT change layout, colors, typography, spacing, borders, glows, animations or component styles. Convert the Zip's HTML into React + TypeScript components and only wire functionality (data, auth, navigation, voice). Where the app differs from the Zip, make the app match the Zip (except the fixes listed in §9).
Also use `voxa_design_system.md` (inside the Zip) for tokens.

## 1. Zip Structure (screen folders, each has `code.html`)
`01._landing_welcome_{desktop|mobile}`, `02._sign_up_*`, `03._choose_voice_*`, `04._choose_look_*`, `05._name_your_assistant_*`, `06._personality_age_*`, `07._what_it_calls_you_*`, `08._intro_speaking_*`, `09._personal_quiz_*`, `10._main_voice_home_*`, `11._memory_panel_*`, `12._skills_panel_*`, `13._character_manager_*`, `14._settings_*`, `15._round_table_mode_*` (30 folders total) + `voxa_design_system.md`.

## 2. Screen → Route → Component Mapping
| Zip folder prefix | Route | Component |
|-------------------|-------|-----------|
| 01._landing_welcome | `/` | `LandingPage` |
| 02._sign_up | `/onboarding/signup` | `SignUpPage` |
| 03._choose_voice | `/onboarding/voice` | `ChooseVoicePage` |
| 04._choose_look | `/onboarding/look` | `ChooseLookPage` |
| 05._name_your_assistant | `/onboarding/name` | `NameAssistantPage` |
| 06._personality_age | `/onboarding/persona` | `PersonaPage` |
| 07._what_it_calls_you | `/onboarding/nickname` | `NicknamePage` |
| 08._intro_speaking | `/onboarding/intro` | `IntroPage` |
| 09._personal_quiz | `/onboarding/quiz` | `QuizPage` |
| 10._main_voice_home | `/app` | `MainVoiceHomePage` |
| 11._memory_panel | `/app/memory` | `MemoryPanel` |
| 12._skills_panel | `/app/skills` | `SkillsPanel` |
| 13._character_manager | `/app/characters` | `CharacterManager` |
| 14._settings | `/app/settings` | `SettingsPanel` |
| 15._round_table_mode | `/app/roundtable` | `RoundTablePage` |

## 3. Design Tokens (from Stitch / `voxa_design_system.md`)
**Colors:** primary `#3FD0E0`, primary-glow `#5EEAD4`, primary-container `#0A232E`, secondary (Skills) `#34D399`, tertiary (Character) `#F87171`, settings-slate `#CBD5E1`, surface `#02070B`, surface-container-low `#050D14`, surface-container `#08141E`, surface-container-high `#0D1E2B`, on-surface `#FFFFFF`, on-surface-variant `#8A9BA8`, outline `#1A4D5C`, outline-variant `#0F2D38`.
**Subsystem colors:** Memory = cyan, Skills = emerald, Character = coral, Settings = slate.
**Fonts:** Barlow Condensed (display/headlines/titles), Inter (body), JetBrains Mono (labels, STEP counters, hex tab tags). Icons: Material Symbols Outlined.
**Type scale (px):** display-lg 64/68 (mobile 32/36), display-md 48/52 (mobile 28/32), headline-lg 40/44 (mobile 28/32), headline-md 28/32, title-lg 20/28, title-md 16/24, body-lg 16/24, body-md 14/20, label-lg 13/18 (+1.5 tracking), label-md 11/16 (+1.8), label-sm 10/14 (+1.6).
**Shape:** `rounded-none`, 1px borders with corner-bracket accents, glass panels (dark translucent), soft cyan outer glow on focus/selected.
**Motion:** state-change 150ms ease-out; surface-enter 300ms `cubic-bezier(0.2,0,0,1)`; hologram-breathe 4000ms ease-in-out; waveform bars pulse ~1.2s. All motion disabled under `prefers-reduced-motion`.
**Signature elements:** HUD ring with tick marks, hologram bust on glowing pedestal, perspective grid floor, drifting particles, 9-segment step progress (bottom-left), Music on/off (bottom-right), karaoke text (spoken words white, rest `#8A9BA8`).

## 4. Responsive Behavior
Mobile folders (`*_mobile`) = layout below 768px (single column: hologram on top, content below, thumb-friendly buttons). Desktop folders (`*_desktop`) = layout from 768px up (two-column split: hologram one side, content other side; landing has top floating navbar). Build **one responsive component per screen**; do not render two separate pages.

## 5. Component Behavior Notes
- **StepProgress:** 9 segments; completed = cyan, current = brighter; map step numbers per `03_App_Flow.md` §3 (Persona and Nickname are both step 5, Intro = 6, Quiz = 7, mic permission = 8, ready = 9).
- **Selected states:** chip/option = cyan fill tint + check icon; unselected options in quiz fade to ~40% opacity after selection.
- **KaraokeText:** spoken words turn white in sync with TTS/captions.
- **Hex tabs:** Memory/Skills/Character/Setting connected to the hologram by colored circuit lines; each opens its panel.
- **Emotion chip:** calm, happy, excited, sad, caring, surprised, serious (small glowing dot + label; colour = tint of primary).
- **Waveform:** driven by real audio level (mic when listening, output when speaking).

## 6. Images & Icons
Hologram bust/character images in the Zip are remote Google URLs (`lh3.googleusercontent.com/aida/...`). Centralize them in `src/assets/images.ts` (three looks: Short bob, Wavy hair, Straight hair, plus pedestal/character thumbnails) so they can be replaced by permanent hosted URLs in the Images workflow. Icons are Material Symbols (font) — keep as is. Do not generate new imagery.

## 7. Accessibility
Visible focus ring (cyan) on every control; all inputs have labels (`sr-only` is fine); contrast: white and `#8A9BA8` on `#02070B` pass; captions for all spoken text; `aria-live="polite"` for transcript and status pill; full keyboard support for carousels (arrow keys), chips, option cards; respect `prefers-reduced-motion`; touch targets ≥ 44px on mobile.

## 8. Gaps & Inconsistencies in the Zip (what AI Studio must do)
Do these **without restyling**; use existing components/styles.
1. **Main Voice Home (mobile):** the Male | Female | Auto toggle is missing (it exists on desktop). Add the same toggle component to mobile (header or under status pill). Emotion chip must show all 7 emotions, not only "Calm".
2. **Choose Voice:** only female voices (Kore, Aoede, Leda, Zephyr) appear. Selecting the Male card must switch the voice chips to Puck, Charon, Fenrir, Orus (and vice versa). Same filtering in Character Manager's voice dropdown.
3. **Hardcoded name "Zara"** appears everywhere in mockups. Replace with the user's chosen assistant name (default suggestion "Zara" only at Name Your Assistant). Mock user name "Aarav" in Sign Up is placeholder text only.
4. **Sign Up:** add an **Email** field and an OTP code state using the same `BracketInput` style, plus the 18+ microcopy.
5. **Steps 8 and 9 of 9:** no screens exist; reuse the Intro Speaking layout (mic permission, then "ready").
6. **Quiz question 3** is not designed; use the same option-card layout.
7. **Landing nav links** (About, Pricing, Download, Blog, Guide, Contact): keep visual, non-functional anchors.
8. Remote image URLs may expire — see §6.
9. Tailwind is loaded via CDN with inline config in each file — replace with one build-time `tailwind.config.ts`.
10. No admin screens exist (by design for v1).
