---
name: "Merux Dark Editorial Fintech Design System"
colorScheme: "dark"
colors:
  bg-base: "#04090B"
  bg-alt: "#060D10"
  bg-surface: "#0A1317"
  bg-elevated: "#0F1C22"
  border-outer: "rgba(255, 255, 255, 0.08)"
  border-inset: "rgba(255, 255, 255, 0.06)"
  border-spotlight: "rgba(16, 185, 129, 0.45)"
  ink-primary: "#F4F7F6"
  ink-body: "#CBD5E1"
  ink-secondary: "#94A3B8"
  ink-muted: "#64748B"
  emerald: "#10B981"
  emerald-hover: "#34D399"
  emerald-on: "#03140E"
  teal: "#2DD4BF"
  cyan: "#38BDF8"
  loss: "#F87171"
typography:
  sans: "Onest, Noto Sans, -apple-system, sans-serif"
  serif-italic: "Playfair Display, Georgia, serif"
  mono: "Inter, Onest, Noto Sans, -apple-system, sans-serif"
spacing:
  max-width: "1160px"
  nav-max-width: "1120px"
  section-desktop: "112px"
  section-mobile: "64px"
  bento-gap: "20px"
rounded:
  outer: "16px"
  inner: "10px"
  navbar: "14px"
  pill: "999px"
---

# Design System: Merux
**Aesthetic:** Dark Editorial Fintech — a calm, instrument-grade financial console built for Kazakhstan SMB owners (`RU / KZ / EN`).

---

## 1. Visual Theme & Atmosphere

Merux pairs **obsidian marine depth** with **surgical emerald light**. Rather than flat black surfaces or loud SaaS neon, every section rests on a four-layer surface elevation ladder starting from abyssal teal-black (`#04090B`). Ambient radial emerald-teal glow lives strictly behind the **Hero Flow Stage** and **Closing Shield** — never behind dense chat feeds, tables, or forms. Borders stay whisper-thin until the user's pointer nears a card seam, illuminating only the `1px` glass edge through a proximity spotlight.

All mascot surfaces and copy uniformly use the name **`Merux Agent`**.

---

## 2. Color Palette & Roles (90 / 8 / 2 Ratio)

### Four-Layer Surface Elevation Ladder (90% neutral foundation)
- **Abyssal Obsidian (`#04090B` / `--bg-base`):** Primary document canvas and Hero floor.
- **Deep Slate-Teal (`#060D10` / `--bg-alt`):** Alternating section backdrop and calm glare-free `#view-chat` reading canvas.
- **Primary Console Surface (`#0A1317` / `--bg-surface`):** Matte Bento card interiors, AI response cards, and sidebar (`rgba(10, 19, 23, 0.78)` with `blur(14px)` for glass panels).
- **Elevated Glass Chrome (`#0F1C22` / `--bg-elevated`):** Floating navbar (`rgba(15, 28, 34, 0.88)` + `blur(18px)`), `⌘K` Command Palette, KPI inset pills, user chat bubbles, and modals.

### Hairline Borders & Ambient Depth (8% structure)
- **Outer Card Seam:** `rgba(255, 255, 255, 0.08)`
- **Nested Inset Divider:** `rgba(255, 255, 255, 0.06)`
- **Spotlight Border Accent:** `rgba(16, 185, 129, 0.45)`
- **Ambient Hero / Finale Glow:** `radial-gradient(ellipse 65% 45% at 50% 18%, rgba(16, 185, 129, 0.16), rgba(13, 148, 136, 0.08) 45%, transparent 75%)`

### Purposeful Brand Accents (2% signal)
- **Primary Signal Emerald (`#10B981`, hover `#34D399`):** Primary pill CTAs (`linear-gradient(180deg, #1FD096 0%, #0FA976 100%)` with deep pine ink `#03140E` for `> 8:1` WCAG AAA contrast), Net Profit line, 1C Laser Scanner beam, active source/tax states, and security shield.
- **Cash Flow Teal-Cyan (`#2DD4BF` / `#38BDF8`):** Cash Flow curve, Hero italic line 2 highlight, and `Merux Agent` glowing visor eyes.
- **Alert Coral (`#F87171` on `rgba(239, 68, 68, 0.10)`, border `rgba(239, 68, 68, 0.28)`):** Reserved exclusively for COGS spikes, loss-making SKUs, and stripped duplicate/summary rows inside the 1C Cleanser.

### Typography Ink Hierarchy (WCAG AA Verified)
- **Primary Display & KPI Figures (`#F4F7F6`):** `17.9:1` contrast on `#0A1317`.
- **Reading Body (`#CBD5E1` / `#94A3B8`):** `12.6:1` / `7.2:1` contrast on `#0A1317`.
- **Secondary Labels & Chart Axes (`#64748B`):** Used for compact axes and metadata; bumped to `#94A3B8` on interactive/readable text to guarantee `>= 4.5:1`.

---

## 3. Typography Rules

- **Primary Sans (`--font-sans`):** `'Onest', 'Noto Sans', -apple-system, sans-serif` — full Cyrillic + Kazakh extended glyphs (`ә ғ қ ң ө ұ ү һ і`). Applied globally and inherited by `button, input, textarea, select, table, th, td`.
- **Editorial Italic Accent (`--font-serif-italic`):** `'Playfair Display', Georgia, serif` (`italic 500/600`) — strictly on line 2 of the Hero `<h1>` only.
- **Financial & Telemetry Numerals (`--font-mono`):** `'Inter', 'Onest', 'Noto Sans', -apple-system, sans-serif` with `font-variant-numeric: tabular-nums` and `font-feature-settings: "tnum" 1, "zero" 0` (clean open zero, no dot/slash) on every tenge figure (`₸`), percentage, date, keyboard shortcut (`⌘K`, `P`), and 1C cleanser row.
- **Type Scale:**
  - `h1` Line 1: `clamp(2.5rem, 5.2vw, 4.25rem)`, weight `700`, `letter-spacing: -0.03em`, `line-height: 1.05`.
  - `h1 em` Line 2: `clamp(2.3rem, 4.9vw, 4rem)`, weight `500`, `font-style: italic`, `letter-spacing: -0.015em`, `line-height: 1.12`.
  - `h2`: `clamp(1.75rem, 3vw, 2.5rem)`, weight `600`, `letter-spacing: -0.025em`, `line-height: 1.15`.
  - `h3`: `1rem–1.125rem`, weight `600`, `line-height: 1.25`.
  - `body`: `15px–17px`, weight `400`, `line-height: 1.55–1.6`.
  - `KPI figures`: `1.5rem–1.75rem`, weight `600`, `tabular-nums`.

---

## 4. Component Stylings & Concentric Geometry

- **Floating Navbar:** Centered pill container (`max-width: 1120px`, `height: 56px`, `border-radius: 14px`, `top: 16px`, `rgba(15, 28, 34, 0.88)` + `blur(18px)`), specular top rim `inset 0 1px 0 rgba(255,255,255,0.09)`, `⌘K` trigger, Privacy Blur eye toggle (`P`), `RU / KZ / EN` switch, and emerald `Launch Platform` pill.
- **Tactile Primary CTAs (`apple-tactile-ui`):** Emerald vertical gradient with pointer-tracked radial light sheen (`--x`, `--y`), subtle `Math.tanh` lean on desktop hover, `box-shadow: 0 0 24px rgba(16, 185, 129, 0.30), inset 0 1px 0 rgba(255, 255, 255, 0.25)`, `-1px` hover lift, `scale(0.98)` press.
- **Cards & Containers:** Concentric radii (`16px` outer card / `15px` matte inner surface / `10px` inset sub-cards / `999px` chips). Shadow: `inset 0 1px 0 rgba(255, 255, 255, 0.09), 0 20px 48px -20px rgba(0, 0, 0, 0.8)`.
- **Data Workspace (`#view-chat`):** Solid `#060D10` background with `#0A1317` AI response panels and `#0F1C22` user bubbles — zero blur shaders or border spotlights over financial tables.

---

## 5. Layout Principles & 6 Signature Interactions

- **6-Band Architecture (`max-width: 1160px`, desktop rhythm `104px–128px`, mobile `64px`):**
  1. Sticky Floating Navbar (`#scroll-progress` + `⌘K` + Privacy Blur + `RU/KZ/EN` + CTA)
  2. Centered Editorial Hero + Interactive **Hero Flow Stage** (`180px` sources → animated SVG Bezier connectors → dual-curve SVG chart with `Jan / Feb / Mar` hover points & floating odometer KPI pills → `170px` **`Merux Agent`** card)
  3. **Modular Architecture** 12-col Bento Grid (6 cards, 3 rows of `span 6 + span 6`)
  4. Pricing (`Standard`/`Standart` vs `Pro 5×`) + centered `Start for free` CTA
  5. Closing Finale (multi-layer SVG MERUX Shield + headline + CTAs + floating **`Merux Agent`**)
  6. 4-Column Footer with Legal modal links

- **Full-Page 3D Dot-Wave Background (`site/wave-bg.js`):** Fixed full-viewport `<canvas>` (`100vw × 100vh`, `z-index: 0`, `pointer-events: none`) spanning all landing bands with scroll-coupled parallax and automatic pause inside `#view-chat`, hidden tabs, and `prefers-reduced-motion`.
- **Top-Left Theme Switcher (Moon ↔ Sun):** `#btn-theme-toggle` on the top-left of the navbar (plus `#btn-theme-chat` in `#view-chat` and `⌘K` command). Displays a **Moon** in Dark theme (`#04090B`), switching to a **Sun** and full WCAG AA **Light theme** (`#F6F8FA` / `#FFFFFF` / `#0F172A`, `localStorage: merux_theme`).
- **6 Signature Interactions (`site/landing-fx.js`, strict CSP, zero deps):**
  1. **Border Proximity Spotlight** (`rAF`-throttled `pointermove`, `1px` edge-only emerald radial mask)
  2. **Mechanical Odometer Number Roll** (`tabular-nums`, `420ms cubic-bezier(0.22, 1, 0.36, 1)`, `20ms` stagger)
  3. **Privacy Blur / Boss Mode** (`P` shortcut + navbar/chat eye toggle, `html[data-privacy="masked"]`, `blur(7px)` on `[data-sensitive-amount]`)
  4. **1C & Kaspi Laser Scanner Sweep** (`600ms` top-to-bottom emerald beam decoding `windows-1251`, striking through `Duplicate` & `Итого:`, revealing `−1,029,000 ₸` phantom revenue removed)
  5. **Command Palette (`⌘K` / `Ctrl+K`)** (focus-trapped `role="dialog"`, live search, `↑`/`↓`/`Enter`/`Esc`, trilingual)
  6. **Full-Viewport Magnetic Drag-and-Drop** (drag-depth counter, corner-bracket glass overlay, `Merux Agent`, localized `uploadPiiHint`, pipes dropped files directly to upload pipeline)
- **Responsive Collapse:** `<= 1024px` narrows Hero side columns to `140px` and collapses center nav links into mobile menu; `<= 768px` (`375×812`) stacks Hero Flow Stage vertically (horizontal source pills, hidden horizontal Bezier SVG, 2-col KPI strip inside chart), stacks Bento to `1fr`, Footer to `2` cols, and guarantees `>= 44px` tap targets with zero horizontal overflow.
- **Accessibility & Motion:** Explicit GPU transitions (`160ms–200ms cubic-bezier(0.2, 0.8, 0.2, 1)`), one-shot `IntersectionObserver` reveals (`500ms cubic-bezier(0.16, 1, 0.3, 1)`), `:focus-visible` `2px solid #34D399`, full `@media (prefers-reduced-motion: reduce)` support.
