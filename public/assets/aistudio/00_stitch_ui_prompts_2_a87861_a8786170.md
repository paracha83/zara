# 00_Stitch_UI_Prompts.md — Voice AI Assistant (Holographic Dark UI)

Ye file Google Stitch ke liye hai. Total **15 screens**, **3 batches** (5-5 screens). Har batch ke shuru mein "Global Design System" wala block paste karein, phir us batch ke 5 prompts. Har screen **Mobile + Desktop dono** mein banwayein.

App ka placeholder naam: **VOXA** (baad mein badal sakte hain). Screenshots se sirf *style/mood* liya gaya hai (dark sci-fi hologram), branding/logo/naam copy nahi kiya gaya.

---

## Screens List

| # | Screen | Batch |
|---|--------|-------|
| 1 | Landing / Welcome | 1 |
| 2 | Sign up (name + WhatsApp number) | 1 |
| 3 | Choose Voice (Male / Female + preview) | 1 |
| 4 | Choose Look (hologram carousel) | 1 |
| 5 | Name Your Assistant | 1 |
| 6 | Personality & Age (chips) | 2 |
| 7 | What it calls you (nickname) | 2 |
| 8 | Intro (assistant speaking, live captions) | 2 |
| 9 | Personal Quiz (3 questions) | 2 |
| 10 | Main Voice Home | 2 |
| 11 | Memory Panel | 3 |
| 12 | Skills Panel | 3 |
| 13 | Character Manager (create / edit / Apply to All) | 3 |
| 14 | Settings | 3 |
| 15 | Round-Table Mode (sab characters baat karein) | 3 |

---

## Global Design System (har batch ke shuru mein paste karein)

```
Design a futuristic, premium, dark "holographic AI" interface.

BACKGROUND: near-black deep navy (#02070B to #050D14), subtle faint perspective grid floor and soft vignette. Tiny floating dust particles.
ACCENT: glowing cyan/teal (#3FD0E0, #5EEAD4) for active elements. Secondary glows: green (#34D399) for Skills, red/coral (#F87171) for Character, soft white-grey (#CBD5E1) for Settings, cyan for Memory.
TEXT: pure white headlines, muted grey-blue (#8A9BA8) for secondary text. Important words in a headline are white while the rest fades to dim grey (karaoke-style reveal).
TYPOGRAPHY: condensed uppercase-friendly display font (Barlow Condensed) for headings; Inter for body; monospace (JetBrains Mono) for small labels like "STEP 4 OF 9" with wide letter-spacing in cyan.
SHAPES: thin 1px cyan borders, sharp corners with small corner-bracket accents (not rounded pills). Buttons are dark glass with cyan outline and soft outer glow. Selected state = filled cyan tint + check icon.
SIGNATURE ELEMENTS: (1) a circular HUD ring with fine tick marks around the central hologram, (2) a translucent glowing hologram bust figure on a glowing circular pedestal, (3) a 9-segment progress bar bottom-left (completed segments cyan, current brighter), (4) small "Music on/off" control bottom-right, (5) top-left small logo + assistant name.
MOTION FEEL: slow breathing glow, particles drifting, waveform pulses when speaking.
Keep it clean, lots of empty space, cinematic. Mobile: single column, hologram on top, content below, thumb-friendly buttons. Desktop: two-column split (hologram one side, content other side).
```

---

## BATCH 1 — Screens 1 to 5

**Screen 1 — Landing / Welcome**
```
Landing screen for "VOXA", a voice AI assistant. Top floating glass navbar: logo, links (Home, About, Pricing, Download, Guide, Contact), "Sign in" text and a white pill "Get Started →" button. Hero: small cyan label "THE CHARACTER", big headline "Meet the mind you talk to.", short grey paragraph, then 4 bullets with colored dots: Memory (cyan), Skills (green), Character (red), Settings (grey). Left/center: a glowing hologram bust inside a dark glass panel, with 4 hexagon-cut tabs (MEMORY, SKILLS, CHARACTER, SETTING) connected to the bust by thin glowing colored circuit lines. Below the bust a small pill: mic icon, waveform, "Zara is speaking", power icon. Floating round help button bottom-right.
```

**Screen 2 — Sign Up**
```
Step 2 of 9. Left side: cyan label "STEP 2 OF 9", headline "What should I call you?", a large input with glowing cyan border and bracket corners, below it label "WhatsApp number — we'll reach you here" with country-code selector (PK +92) and number field with underline style, then a bracket-style "CONTINUE" button. Right side: a huge glowing particle sphere (thousands of blue dots forming a globe with a bright white core) inside a thin HUD ring with tick marks. Bottom-left progress bar 2/9, bottom-right "Already have an account? Sign in" and "Music off".
```

**Screen 3 — Choose Voice**
```
Step 3 of 9. Headline "Choose how I sound." Two large selectable holographic cards side by side: FEMALE and MALE, each with a soft glowing silhouette, animated waveform and a "Preview voice" play button. Below, a horizontal list of 4 voice chips for the selected gender (female: Kore, Aoede, Leda, Zephyr; male: Puck, Charon, Fenrir, Orus), each with a tiny play icon. Selected card has cyan glow and check icon. Buttons: BACK and "CHOOSE THIS VOICE". Small note: "Same personality, only the voice changes."
```

**Screen 4 — Choose Look**
```
Step 4 of 9. Headline "Choose her look." with subtext "Same voice, same personality. Only the look changes." A 3D-style carousel: center hologram bust large and bright on a glowing circular pedestal, left and right busts smaller and dimmer (Short bob, Wavy hair, Straight hair). Circular arrow buttons far left and far right. Under the center bust: bold name "Wavy hair" and small description "Long, flowing waves". Buttons: BACK and "✓ CHOOSE THIS LOOK". Faint grid floor under pedestals.
```

**Screen 5 — Name Your Assistant**
```
Step 5 of 9. Left: large circular HUD frame containing the glowing hologram bust with floating particles. Right: cyan label "STEP 5 OF 9", headline in two-tone text: "Ek baat... abhi mera koi naam nahi hai. Tum rakh do na?" (first words white, rest dim). A big input prefilled "ZARA" with cyan border, small helper text "Any name you like. You will call her by this name.", button "CONTINUE WITH ZARA" and a ghost BACK button.
```

---

## BATCH 2 — Screens 6 to 10
(Pehle Global Design System dobara paste karein.)

**Screen 6 — Personality & Age**
```
Step 5 of 9 style layout: hologram in HUD ring on left. Right: headline "Aur meri umar? Tum hi chun lo." Label "Her age — choose one, or write your own". Row of small bracket chips: 21, 24, 27, 31 and a dashed-border "other" chip (selected chip has cyan fill). Below, a second label "Her vibe" with chips: Calm, Playful, Caring, Professional, Poetic. Buttons CONTINUE and BACK.
```

**Screen 7 — What It Calls You**
```
Same split layout. Headline "Aur main tumhein kya bulaun?" with dim secondary line. Label "What she calls you — choose one, or write your own". Chips: the user's name, "Boss", "Dost", plus a dashed chip with a text input for custom nickname. Buttons: DONE and BACK.
```

**Screen 8 — Intro (Speaking)**
```
Step 6 of 9. Centered large hologram inside a faint HUD circle with soft glow. Bottom center: small label "STEP 6 OF 9 | ZARA IS SPEAKING" and big two-line live caption where spoken words turn white and unspoken words stay dim grey. Tiny "Skip" underlined link below. Optional animated waveform behind the caption.
```

**Screen 9 — Personal Quiz**
```
Step 7 of 9, "Question 1 of 3". Left column: headline "When do you most wish someone was there?", subtext "Choose one. There is no wrong answer.", four stacked option cards with circle radio (Late at night, After a long day, When something good happens, When things go wrong). Selected card = cyan border + filled check circle, others fade to 40% opacity. BACK button. Right: hologram in HUD ring with a spoken caption under it. Also show the variant for Question 2: "How often do you say 'I'm fine' when you are not?" (Almost every day, Often, Sometimes, Almost never).
```

**Screen 10 — Main Voice Home**
```
The main app screen. Center: large glowing hologram character in HUD ring with pedestal. Under it: big circular mic button with pulsing cyan ring and live waveform. Top bar: logo, current character name, emotion indicator chip (Happy / Calm / Sad / Excited with a small glowing dot), Male|Female|Auto toggle. Left or bottom: 4 glowing hex tabs (Memory, Skills, Character, Settings) connected by colored circuit lines to the hologram. Right: collapsible transcript panel with chat bubbles (user in grey glass, assistant in cyan glass) and a text input. Status pill: "Listening…".
```

---

## BATCH 3 — Screens 11 to 15
(Pehle Global Design System dobara paste karein.)

**Screen 11 — Memory Panel**
```
Cyan-themed slide-in panel over the dim main screen. Title "MEMORY". Sections: "What I know about you" (cards: name, nickname, preferences, important dates), "Recent conversations" timeline, search bar, and per-item edit/delete icons. Buttons: "Add memory", "Clear all" (red outline).
```

**Screen 12 — Skills Panel**
```
Green-themed panel. Title "SKILLS". Grid of skill cards with icon, name, short description and toggle: Web Development, Graphic Design, Image Generation, Web Search, Files, Reminders. A "Plugins" section with "+ Add skill" card, and an "Updates" card showing "New skills available — Review & approve" with an Update button.
```

**Screen 13 — Character Manager**
```
Red/coral-themed full screen. Left: list of character cards with hologram thumbnails (Sufi Baba, Meera, Zara...) and a "+ New character" card. Right: edit form: Name, Gender (Male/Female segmented), Voice dropdown filtered by gender with preview button, Personality text area, Language style (Urdu / Hindi / English / Mix), Speaking speed slider, Emotions chips (khushi, hamdardi, josh, udaasi, hairat). Bottom: sticky bar with SAVE, DELETE and a prominent toggle "APPLY TO ALL" with sub-checkbox "Also override gender and voice for all characters".
```

**Screen 14 — Settings**
```
Neutral grey-white themed panel. Title "SETTINGS". Groups: Voice (global Male/Female/Auto, speed, volume), Listening (wake word, noise filter, push-to-talk), Language (Urdu, Hindi, English), Emotions (intensity slider), Auto-updates (toggle "Keep assistant updated"), Privacy (clear memory, export data), Music on/off, Account.
```

**Screen 15 — Round-Table Mode**
```
Group conversation screen. Multiple smaller hologram characters arranged in a semicircle around a center table ring; the one currently speaking is enlarged with a bright cyan halo and waveform, others dimmed. Each character shows name tag and emotion dot. Bottom: shared live transcript with colored speaker names, mic button, and "Who speaks next: Auto / Manual" toggle. Top: "ROUND TABLE" label and "Exit".
```

---

## Stitch Se Kaam Hone Ke Baad
1. Saari screens ka UI code **Zip** download karein.
2. Zip mujhe dikhayein, main review karunga.
3. Sab theek hone par Zip Google Drive mein jayegi aur uske baad 6 Project Main Documents banenge.
