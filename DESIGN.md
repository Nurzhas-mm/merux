# DESIGN.md — Merux Design System

**Brand Essence:** *Merus* (Latin: pure, clear, unmixed). Merux turns messy daily business reality (Kaspi QR screenshots, WhatsApp orders, courier receipts, Excel sheets) into crystal-clear profit truth.

---

## 1. Typography
- **Display & UI Sans:** `Onest` (`400`, `500`, `600`, `700`, `800`) — geometric humanist face with native Russian and Kazakh Cyrillic (`ә, ғ, қ, ң, ө, ұ, ү, һ, і`). Never use `Inter`, `Roboto`, or `Plus Jakarta Sans`.
- **Financial Numerals Only:** `JetBrains Mono` (`500`, `600`) with `font-variant-numeric: tabular-nums` exclusively for currency (`₸`), percentages, counts, and SKU codes.
- **Scale:**
  - Hero Display: `clamp(2.35rem, 4.4vw, 3.65rem)`, weight `800`, line-height `1.06`, tracking `-0.035em`.
  - Section Heading: `clamp(1.8rem, 3vw, 2.45rem)`, weight `800`, line-height `1.14`, tracking `-0.03em`.
  - Body Copy: `1rem` (`16px`), line-height `1.6`, max measure `58ch`.

## 2. Color Tokens (WCAG AA ≥ 4.5:1 Verified)
| Token | Hex | Role |
|---|---|---|
| `--bg` | `#FFFFFF` | Primary editorial canvas |
| `--bg-soft` | `#F6F8FB` | Subtle surface tint & sidebar |
| `--bg-obsidian` | `#0B1220` | High-contrast dark anchor (nav CTA, export panel, closing CTA) |
| `--ink` | `#0B1220` | Primary headlines & data |
| `--ink-2` | `#334155` | Body copy (contrast 9.8:1 on white) |
| `--ink-3` | `#4B5A70` | Secondary labels & captions (contrast 6.4:1 on `#F6F8FB`) |
| `--accent` | `#2563EB` | Primary interactive cobalt |
| `--emerald` | `#0F766E` | Positive profit / applied state |
| `--amber` | `#B45309` | Reorder alerts & anomaly callouts |
| `--red` | `#B91C1C` | Destructive actions & errors |
| `--border` | `#E5EAF1` | 1px structural hairlines |

## 3. Anti-Slop Layout & Surface Rules
- **Asymmetric Editorial Hero:** Left column carries the headline, value proposition, CTAs, and proof strip; right column carries the interactive live AI stage. Avoid generic centered hero + 3 identical icon-card grids.
- **Zero Purple Gradients & Zero Neon Glows:** Elevation uses neutral offset shadows (`rgb(11 18 32 / 0.08)`), never colored halos.
- **Zero Eyebrow Kickers:** Headings stand on their own without tiny uppercase pill labels above them.
- **Consistent SVG Iconography:** 1.75–2.1px stroke inline SVGs only; never use emoji as UI icons.

## 4. Accessibility Floor (`a11y-debugging`)
- Skip-to-main-content link (`.skip-link`) visible on keyboard focus.
- All interactive buttons and mobile tap targets ≥ `44–48px` on viewports `≤ 480px`.
- Clear `2px solid var(--accent)` `:focus-visible` rings on all controls.
- `prefers-reduced-motion: reduce` disables scroll reveal transforms and animations.
- Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<aside>`, `<footer`, `role="dialog"`, `aria-live="polite"`).
