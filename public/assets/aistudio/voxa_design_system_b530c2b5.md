---
name: "VOXA Holographic AI"
description: "Futuristic dark holographic voice AI interface with deep-navy HUD surfaces, glowing cyan accents, corner-bracket geometry, and condensed display typography."
---

## Overview

VOXA is a cinematic, futuristic dark-mode holographic voice AI interface. It evokes calm intelligence and sci-fi precision: a translucent holographic companion suspended inside a calibrated circular HUD ring over a near-black deep-navy void. Generous negative space keeps focus on the central hologram and the spoken conversation, while crisp 1px cyan borders and corner-bracket accents structure interactive controls without visual clutter.

## Colors

The palette is built for a dark-only holographic environment, anchored by deep navy void surfaces (`#02070B` to `#050D14`) and high-luminance cyan (`#3FD0E0`) for primary focus and active HUD states. Secondary module accents distinguish the four core assistant pillars—Memory (cyan), Skills (emerald green `#34D399`), Character (coral red `#F87171`), and Settings (cool slate `#CBD5E1`)—while muted grey-blue (`#8A9BA8`) handles secondary copy and unspoken karaoke-style caption words.

- **Primary & Cyan Glow:** `#3FD0E0` and `#5EEAD4` drive active HUD rings, selected states, circuit lines, and primary actions.
- **Module Accents:** Skills (`#34D399`), Character (`#F87171`), Settings (`#CBD5E1`), and Memory (`#3FD0E0`) appear on hex tabs, circuit traces, and status dots.
- **Surfaces:** `#02070B` serves as the base void canvas, stepping outward through `#050D14`, `#0A1620`, and `#10202D` for glass panels and elevated controls.

```yaml
colors:
  primary: "#3FD0E0"
  on-primary: "#02070B"
  primary-container: "#00363C"
  on-primary-container: "#CCF9FF"
  accent-teal: "#5EEAD4"
  accent-skills: "#34D399"
  accent-character: "#F87171"
  accent-settings: "#CBD5E1"
  surface: "#02070B"
  surface-container-low: "#050D14"
  surface-container: "#0A1620"
  surface-container-high: "#10202D"
  on-surface: "#FFFFFF"
  on-surface-variant: "#8A9BA8"
  outline: "#3FD0E0"
  outline-variant: "#1E4D53"
  error: "#F87171"
  on-error: "#02070B"
```

## Typography

A three-font technical hierarchy pairs **Barlow Condensed** for uppercase-friendly display headlines, **Inter** for clean body copy and conversational transcripts, and **JetBrains Mono** for HUD telemetry labels (`STEP 4 OF 9`, status tags, and progress readouts) with wide letter-spacing. Karaoke-style reveal headlines highlight active or important words in pure white while remaining words recede to `#8A9BA8`.

```yaml
typography:
  display-lg:
    fontFamily: "Barlow Condensed"
    fontSize: 56px
    fontWeight: 600
    lineHeight: 60px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Barlow Condensed"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Barlow Condensed"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: 0px
  headline-lg-mobile:
    fontFamily: "Barlow Condensed"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Barlow Condensed"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0.25px
  title-lg:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 1.5px
  label-md:
    fontFamily: "JetBrains Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 1.8px
  label-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 10px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 1.6px
```

## Layout & Spacing

Desktop screens use a two-column split (12-column grid, max-width `1280px`, `32px` gutters) that balances the central holographic HUD stage on one side against focused onboarding or control content on the other. Mobile screens (`390px`) collapse to a single-column stack with the hologram stage on top, thumb-friendly full-width actions below, and a `20px` outer margin. All spacing follows a strict `4px` / `8px` rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Depth is achieved through translucent dark glass panels, 1px hairline cyan borders (`outline-variant` at rest, `outline` on active/hover), and subtle outer cyan glow halos around active HUD rings and selected controls. Background depth is anchored by a faint perspective grid floor, soft radial vignette, and drifting dust particles rather than heavy drop shadows.

## Shapes

VOXA favors crisp, architectural corners (`2px`–`4px`) accented with 1px L-shaped cyan corner brackets on primary panels, inputs, and CTA buttons. Circular geometry (`9999px`) is reserved for the central HUD ring, hologram pedestal, circular arrow/mic controls, and the landing header's primary "Get Started" pill.

```yaml
rounded:
  none: 0px
  xs: 2px
  sm: 4px
  DEFAULT: 4px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Motion is calm, atmospheric, and responsive. Interactive hover and selection states snap in `150ms`, while HUD overlays and slide-in panels enter smoothly in `300ms`. Ambient motion—slow breathing glow on the hologram pedestal, subtle drifting particles, and reactive waveform pulses while speaking—gives the assistant presence without distracting from reading or voice input.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  hologram-breathe:
    duration: 4000ms
    delay: 0ms
    timingFunction: ease-in-out
```

## Voice & Content Strategy

- **Tone of voice:** Intimate, calm, and perceptive—occasionally blending warm English with conversational Roman Urdu/Hindi phrases where appropriate for character onboarding.
- **Capitalisation:** Display headlines use sentence case with selective white-vs-dim-grey word emphasis; monospace HUD labels and primary bracket buttons use uppercase (`STEP 2 OF 9`, `CONTINUE`, `MEMORY`).
- **Button and action labels:** Direct and outcome-driven (`Get Started →`, `Choose This Voice`, `Continue with Zara`).
- **Status copy:** Concise, real-time telemetry (`Zara is speaking`, `Listening…`, `Music off`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
