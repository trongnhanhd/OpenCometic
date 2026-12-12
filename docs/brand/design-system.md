---
name: "Open Cosmetic Design System"
description: "Clinical-botanical open-source cosmetic formulation platform powered by AI, built on crisp emerald-teal surfaces, coral AI accents, and high-legibility geometric typography."
---

## Overview

Open Cosmetic is an open-source cosmetic formulation platform supported by AI. The interface blends **Minimalism** with **Modern Technical** clarity: generous botanical-tinted whitespace, crisp tonal surface layering, and deliberate coral-amber accents reserved strictly for AI-assisted insights and formulation actions.

The target audience includes cosmetic chemists, indie skincare formulators, and open-source contributors who value transparency, scientific precision, and effortless collaboration.

## Colors

The palette derives from the brand's vibrant emerald-teal (`#008763`), electric mint (`#2DD4A8`), and coral-orange (`#F25C3B`) AI spark. Light mode uses a fresh, clean botanical-white canvas (`#F6FBF5`) with high-contrast forest ink (`#171D1A`), while dark mode shifts to deep midnight-forest neutrals (`#0F1512`) with luminous mint-emerald primaries.

- **Primary (`#006B4E` / `#71DAB0`):** Primary actions, active navigation states, and brand anchors.
- **Secondary (`#006C53` / `#3EDEB2`):** Supporting formulation tags, ingredient chips, and secondary controls.
- **Tertiary (`#B02D10` / `#FFB4A3`):** Reserved for AI Assistant highlights, neural spark indicators, and smart formulation suggestions.

```yaml
colors:
  accent-ai: "#F25C3B"
  accent-mint: "#2DD4A8"
  light:
    primary: "#006B4E"
    on-primary: "#FFFFFF"
    primary-container: "#008763"
    on-primary-container: "#FFFFFF"
    secondary: "#006C53"
    on-secondary: "#FFFFFF"
    secondary-container: "#5FF9CA"
    on-secondary-container: "#007057"
    tertiary: "#B02D10"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#D24627"
    on-tertiary-container: "#FFFFFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F6FBF5"
    on-background: "#171D1A"
    surface: "#F6FBF5"
    surface-dim: "#D6DBD6"
    surface-bright: "#F6FBF5"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F0F5F0"
    surface-container: "#EAEFEA"
    surface-container-high: "#E4E9E4"
    surface-container-highest: "#DFE4DF"
    on-surface: "#171D1A"
    surface-variant: "#D9E6DD"
    on-surface-variant: "#3E4943"
    outline: "#6E7A73"
    outline-variant: "#BDCAC1"
    inverse-surface: "#2C322E"
    inverse-on-surface: "#EDF2ED"
    inverse-primary: "#71DAB0"
  dark:
    primary: "#71DAB0"
    on-primary: "#003827"
    primary-container: "#008763"
    on-primary-container: "#FFFFFF"
    secondary: "#3EDEB2"
    on-secondary: "#00382A"
    secondary-container: "#00C297"
    on-secondary-container: "#004937"
    tertiary: "#FFB4A3"
    on-tertiary: "#630F00"
    tertiary-container: "#D24627"
    on-tertiary-container: "#FFFFFF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#0F1512"
    on-background: "#DFE4DF"
    surface: "#0F1512"
    surface-dim: "#0F1512"
    surface-bright: "#353A37"
    surface-container-lowest: "#0A0F0D"
    surface-container-low: "#171D1A"
    surface-container: "#1B211E"
    surface-container-high: "#262B28"
    surface-container-highest: "#303633"
    on-surface: "#DFE4DF"
    surface-variant: "#3E4943"
    on-surface-variant: "#BDCAC1"
    outline: "#87948C"
    outline-variant: "#3E4943"
    inverse-surface: "#DFE4DF"
    inverse-on-surface: "#2C322E"
    inverse-primary: "#006C4E"
```

## Typography

An editorial-scientific pairing: **Playfair Display** brings luxury cosmetic editorial character to headlines, **Raleway** delivers crisp geometric legibility for UI copy and Vietnamese diacritics, and **Red Hat Mono** provides precision for ingredient percentages, INCI codes, and formula ratios.

```yaml
typography:
  display-lg:
    fontFamily: "Playfair Display"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 56px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Playfair Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Playfair Display"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Playfair Display"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Raleway"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Raleway"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Raleway"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Raleway"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Raleway"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop uses a **Fixed-Max-Width Grid** (`max-w-7xl` / `1280px` container) with a 12-column CSS Grid and `24px` gutters. Mobile collapses cleanly to a single-column **Fluid Grid** with `16px` page margins. A strict `4px` / `8px` spacing scale governs all internal component padding and section rhythm.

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

Hierarchy relies on **Tonal Layers** and **Low-contrast Outlines** rather than heavy drop shadows. Primary page backgrounds sit on `surface`, formula cards step up to `surface-container-lowest` (`#FFFFFF`) with a hairline `outline-variant` border, and AI assistant panels use `surface-container-low`.

## Shapes

Clean, approachable precision: medium rounded corners (`12px`–`16px`) for formula cards and workspace panels, `8px` for inputs and standard buttons, and `full` (`9999px`) for ingredient tags, status pills, and primary pill actions.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and scientific. Interactive state changes land in `120ms` (`ease-out`), while panels and AI suggestion drawers enter in `240ms` with a decelerating curve. Always respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and color.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Clear, scientific, and collaborative—like a knowledgeable formulation chemist welcoming contributors. Avoid marketing buzzwords.
- **Capitalisation:** Sentence case for headings, buttons, and navigation items; exact INCI names for cosmetic ingredients.
- **Button and action labels:** Action-oriented verb phrases (e.g., *Tạo công thức mới*, *Phân tích với AI*, *Sao chép công thức*).
- **Numbers & units:** Always use `tabular-nums` and `Spline Sans Mono` for ingredient percentages (`%`), pH values, and batch weights (`g`, `ml`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
