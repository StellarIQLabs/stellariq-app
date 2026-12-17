# StellarIQ Give — Design Guide

This document is the reference for the visual language of StellarIQ Give.
Every new page and component should follow these rules so the UI stays coherent.

---

## Contents

1. [Design principles](#1-design-principles)
2. [Colour palette](#2-colour-palette)
3. [Typography](#3-typography)
4. [Spacing & layout](#4-spacing--layout)
5. [Border radius](#5-border-radius)
6. [Shadows & elevation](#6-shadows--elevation)
7. [The receipt component](#7-the-receipt-component)
8. [Button styles](#8-button-styles)
9. [Other UI components](#9-other-ui-components)
10. [Accessibility](#10-accessibility)

---

## 1 Design principles

**Light and calm.** The ground is a cool sage-white (`background`), with white surfaces floating above it. Dark ink is used for text; a teal accent drives actions and progress; marigold gold is reserved for receipt moments — it appears nowhere else.

**Typography does the heavy lifting.** Large, bold headings in Bricolage Grotesque and compact monospaced numbers create a data-rich but readable density. Never reach for colour or borders to create hierarchy when scale and weight can do it.

**Every receipt tells a story.** Donation receipts are the centrepiece of the product. They borrow the aesthetic of physical paper receipts — perforated edges, dashed rules, monospaced line items — to reinforce immutability and trust. Treat them with care.

---

## 2 Colour palette

Tokens are the single source of truth. Import from `packages/ui/src/tokens.ts`; use the Tailwind classes listed below everywhere else.

### Core surface

| Token           | Hex       | Tailwind class      | Use                            |
| --------------- | --------- | ------------------- | ------------------------------ |
| `background`    | `#f3f5f3` | `bg-background`     | Page background                |
| `surface`       | `#ffffff` | `bg-surface`        | Cards, modals, inputs          |
| `surfaceRaised` | `#e9eeeb` | `bg-surface-raised` | Hover states, skeleton loaders |
| `border`        | `#d8dfdb` | `border-border`     | All borders and dividers       |

### Text

| Token       | Hex       | Tailwind class        | Use                                             |
| ----------- | --------- | --------------------- | ----------------------------------------------- |
| `text`      | `#0f1b24` | `text-text`           | Primary text                                    |
| `textMuted` | `#5a6872` | `text-muted`          | Labels, captions, secondary info                |
| `ink`       | `#0b1620` | `text-ink` / `bg-ink` | High-contrast fills (primary button background) |

### Accent & semantic

| Token        | Hex                     | Tailwind class                    | Use                                                 |
| ------------ | ----------------------- | --------------------------------- | --------------------------------------------------- |
| `accent`     | `#0e7c66`               | `text-accent` / `bg-accent`       | Links, focus rings, progress bars, eyebrow labels   |
| `accentSoft` | `rgba(14,124,102,0.10)` | `bg-accent-soft`                  | Accent tinted backgrounds                           |
| `cyan`       | `#2a8fa3`               | `text-cyan` / `bg-cyan`           | Supplementary accent (charts)                       |
| `positive`   | `#12a37c`               | `text-positive` / `bg-positive`   | Success states, positive percentage changes         |
| `negative`   | `#c2412d`               | `text-negative` / `bg-negative`   | Errors, negative percentage changes, danger buttons |
| `warning`    | `#b7791f`               | `text-warning` / `bg-warning`     | Caution badges                                      |
| `highlight`  | `#f2b441`               | `text-highlight` / `bg-highlight` | Receipt "On-chain" stamp only                       |

### Rules

- **Never use `highlight` outside the receipt context.** It is the visual signature of an on-chain event and loses meaning if used decoratively elsewhere.
- Use `positive` for completed/success states and progress fill gradients. Use `accent` for interactive affordances (buttons, links, focus rings).
- Avoid manual hex values in component code. If a colour is missing from the palette, propose adding a token; do not embed raw hex.

---

## 3 Typography

### Typefaces

| Role    | Family                                | CSS class      | Used for                                                           |
| ------- | ------------------------------------- | -------------- | ------------------------------------------------------------------ |
| Display | Bricolage Grotesque → Instrument Sans | `font-display` | Headings (`h1`–`h4`), stat values, large numerals                  |
| Body    | Instrument Sans                       | `font-sans`    | All running text (the default)                                     |
| Mono    | JetBrains Mono                        | `font-mono`    | Receipt line items, amounts, addresses, receipt number, ledger IDs |

Fonts are loaded from Google Fonts in `apps/web/src/app/layout.tsx`. Do not change the weights loaded there without auditing all usage.

### Type scale

Base font size is **15 px** (set in `body`). All sizes below are in Tailwind's rem-based scale.

| Step                                 | Tailwind    | Approx px    | Use                                                         |
| ------------------------------------ | ----------- | ------------ | ----------------------------------------------------------- |
| `text-[10px]`                        | —           | 10 px        | Table column headers (`uppercase tracking-wider`)           |
| `text-[11px]`                        | —           | 11 px        | Receipt "DONATION RECEIPT" label, campaign ID label         |
| `text-xs`                            | `text-xs`   | 12 px        | Eyebrow labels (`.eyebrow`), badges, captions, memo counter |
| `text-sm`                            | `text-sm`   | 14 px        | UI copy, table cells, button text (`sm`/`md` sizes)         |
| `text-base`                          | `text-base` | 15 px (body) | Default running text                                        |
| `text-lg`                            | `text-lg`   | 18 px        | Lead paragraph text (`leading-relaxed`)                     |
| `text-xl`                            | `text-xl`   | 20 px        | Card titles                                                 |
| `text-2xl`                           | `text-2xl`  | 24 px        | Stat values (mobile), `h2` subheadings                      |
| `text-3xl`                           | `text-3xl`  | 30 px        | Receipt total amount                                        |
| `text-4xl`                           | `text-4xl`  | 36 px        | Section headings                                            |
| `text-5xl` / `text-6xl` / `text-7xl` | —           | 48–72 px     | Hero `h1`                                                   |

### Heading defaults

`h1`–`h4` pick up `font-display`, `tracking-tight` (`letter-spacing: -0.02em`), and `line-height: 1.1` from `globals.css`. Do not apply these manually; let the global rule do it.

### Eyebrow labels

The `.eyebrow` utility class (`globals.css`) produces the small-caps category labels used above headings throughout the app:

```css
.eyebrow {
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--siq-accent);
}
```

Use an eyebrow + heading pair to introduce every major page section.

### Tabular numbers

Any numeric data that sits in a column or changes dynamically must use `tabular-nums` so digits do not shift the layout as values update.

```tsx
<span className="font-mono tabular-nums">1 234.56</span>
```

---

## 4 Spacing & layout

The app uses **Tailwind's default 4 px base grid**. Stick to multiples of 4 px for all margin, padding, and gap values.

### Page shell

- Max content width: `max-w-6xl` (72 rem) centred with `mx-auto`.
- Horizontal padding: `px-5` (20 px) on small screens; the shell does not widen this automatically, so add responsive overrides where needed.
- Vertical section gap: `gap-24` between home-page sections (`96 px`).

### Card interior

- Padding: `p-5` (20 px).
- Card header (title + action row): `px-5 py-4` with a bottom border.

### Form elements

- Input height: `h-12` (48 px).
- Input horizontal padding: `px-4` (16 px).
- Label-to-input gap: `gap-1.5` (6 px).
- Field-to-field gap: `gap-5` (20 px).

### Inline gaps

- Icon-to-label gap: `gap-2` (8 px).
- Badge dot-to-text gap: `gap-1.5` (6 px).

---

## 5 Border radius

| Token        | Value   | Tailwind       | Use                                           |
| ------------ | ------- | -------------- | --------------------------------------------- |
| `radii.sm`   | 6 px    | `rounded-sm`   | Subtle — memo blockquote, inner cells         |
| `radii.md`   | 10 px   | `rounded-md`   | Inputs, detail rows, small chips              |
| `radii.lg`   | 14 px   | `rounded-lg`   | Cards (`Card` component), form panels         |
| `radii.xl`   | 20 px   | `rounded-xl`   | Campaign cards, stat panels, large containers |
| `radii.full` | 9999 px | `rounded-full` | Buttons, badges, pill chips, progress bars    |
| `28px`       | 28 px   | `rounded-2xl`  | Reserved for future large modals              |

**Receipt cards use `rounded-sm`.** This is intentional — the near-square corners reinforce the paper slip aesthetic. Do not round them further.

---

## 6 Shadows & elevation

Two shadows are defined. Use them and nothing else.

| Token          | Tailwind      | Intent                                                      |
| -------------- | ------------- | ----------------------------------------------------------- |
| `shadows.card` | `shadow-card` | Default resting elevation for every card and panel          |
| `shadows.glow` | `shadow-glow` | Hover elevation on campaign cards; also the hero CTA button |

`shadow-glow` is a large, low-opacity teal bloom (`rgba(14,124,102,0.45)`). It reinforces the accent colour and must only appear on hover or focus states — never as a persistent shadow.

---

## 7 The receipt component

### Visual anatomy

```
╭────────────────────────────╮   ← perforated top edge (::before)
│                            │
│  DONATION RECEIPT  ╭──────╮│
│  No. 000042        │ON-   ││
│                    │CHAIN ││
│                    ╰──────╯│
│ - - - - - - - - - - - - - │   ← dashed rule (.rule-dashed)
│                            │
│  Campaign    Clean Water   │
│  Donor       G3...X7       │   ← monospaced line items (font-mono)
│  When        2 hours ago   │
│  Ledger      1 234 567     │
│                            │
│  "Good luck with the       │   ← optional memo blockquote
│   project!"                │
│                            │
│ - - - - - - - - - - - - - │
│                            │
│  TOTAL         42.00 XLM   │   ← display font, large, right-aligned
│  Paid directly to…         │
│                            │
│  View receipt #42 →        │
│                            │
╰────────────────────────────╯   ← perforated bottom edge (::after)
```

### Implementation

The `.receipt` CSS class (defined in `globals.css`) provides the visual structure. The `ReceiptCard` component wraps it.

**Perforated edges** are created with `::before` and `::after` pseudo-elements. Each uses a radial-gradient to punch semi-circles along the top and bottom edges, mimicking a tear-off receipt:

```css
.receipt::before {
  top: -8px;
  background-image: radial-gradient(circle at 8px 8px, var(--siq-surface) 6px, transparent 6.5px);
  background-size: 16px 8px;
  background-repeat: repeat-x;
}
.receipt::after {
  bottom: -8px;
  background-image: radial-gradient(circle at 8px 0, var(--siq-surface) 6px, transparent 6.5px);
  background-size: 16px 8px;
  background-repeat: repeat-x;
}
```

The parent container must have enough vertical overflow space (at least 8 px top and bottom) or use `overflow-visible` for the perforations to show.

**Dashed rules** between sections use the `.rule-dashed` class:

```css
.rule-dashed {
  border-top: 1.5px dashed var(--siq-border);
}
```

**The "On-chain" stamp** sits in the top-right corner, rotated `-6deg`, bordered in `highlight`, with text colour `#9a6a0c` (a readable dark gold). Do not change its colour to any palette token — the specific amber tone is intentional.

**Typography inside a receipt**

| Element                  | Style                                                         |
| ------------------------ | ------------------------------------------------------------- |
| "DONATION RECEIPT" label | `font-mono text-[11px] uppercase tracking-[0.2em] text-muted` |
| Receipt number           | `font-mono text-sm font-semibold`                             |
| Line-item labels         | `font-mono text-[13px] text-muted`                            |
| Line-item values         | `font-mono text-[13px] text-text`                             |
| Memo text                | `text-sm italic text-muted`, `bg-background`, `rounded-md`    |
| "TOTAL" label            | `font-mono text-xs uppercase tracking-[0.18em] text-muted`    |
| Total amount             | `font-display text-3xl font-bold tracking-tight`              |

### When to use ReceiptCard

| Situation                                  | Usage                                                                               |
| ------------------------------------------ | ----------------------------------------------------------------------------------- |
| Hero section — most recent donation        | `<ReceiptCard linked />` with a slight rotation (`rotate-[1.5deg]`) for personality |
| Receipts list page                         | `<ReceiptCard linked />` at default rotation                                        |
| Individual receipt page (`/receipts/[id]`) | `<ReceiptCard linked={false} />` alongside the full detail panel                    |

Do not use ReceiptCard as a generic information card for non-receipt content. It carries specific "on-chain document" semantics.

### Rotating the receipt

The hero shows the receipt at `rotate-[1.5deg]` to give a tactile, slightly-picked-up feel. This is the only place a rotation is applied. Do not rotate receipt cards on list pages.

---

## 8 Button styles

All buttons use the `Button` component from `@stellariq/ui`. The component applies `rounded-full` and `font-semibold` to all variants.

### Variants

| Variant     | Background           | Text         | Hover                                     | When to use                                                                             |
| ----------- | -------------------- | ------------ | ----------------------------------------- | --------------------------------------------------------------------------------------- |
| `primary`   | `bg-ink` (`#0b1620`) | `text-white` | `hover:bg-accent`                         | The main call-to-action on a page or form. One per visible context.                     |
| `secondary` | `bg-surface`         | `text-text`  | `hover:border-text`                       | Secondary actions alongside a primary — e.g. "How it works" next to "Browse campaigns". |
| `ghost`     | transparent          | `text-muted` | `hover:bg-surface-raised hover:text-text` | Low-emphasis utility actions — e.g. "Get test XLM" in the donate form.                  |
| `danger`    | `bg-negative`        | `text-white` | `hover:brightness-110`                    | Destructive or irreversible actions. Confirm with the user before triggering.           |

### Sizes

| Size           | Height         | Padding | Text        | When to use                                         |
| -------------- | -------------- | ------- | ----------- | --------------------------------------------------- |
| `sm`           | 36 px (`h-9`)  | `px-4`  | `text-sm`   | Compact UI — ghost utility actions, inline controls |
| `md` (default) | 44 px (`h-11`) | `px-5`  | `text-sm`   | Most form submit buttons and secondary CTAs         |
| `lg`           | 48 px (`h-12`) | `px-7`  | `text-base` | Hero CTAs, donate form submit button                |

### Loading and disabled states

Pass `loading` to show "Loading…" and prevent double-submission. Pass `disabled` for validation failures. Both apply `opacity-50 cursor-not-allowed`.

```tsx
<Button size="lg" loading={busy} disabled={memoTooLong}>
  Donate
</Button>
```

### Inline CTAs (not using Button)

When a button-like link must be an `<a>` or `<Link>` and you cannot use the Button component, copy these classes:

**Primary inline CTA:**

```
inline-flex h-12 items-center rounded-full bg-ink px-7 text-sm font-semibold text-white
shadow-glow transition-colors hover:bg-accent
```

**Secondary inline CTA:**

```
inline-flex h-12 items-center rounded-full border border-border bg-surface px-7
text-sm font-semibold transition-colors hover:border-text
```

This pattern appears on the home page hero and the receipt detail page. Keep them in sync with the Button component's variant classes.

---

## 9 Other UI components

### Card

`Card` from `@stellariq/ui` provides a white panel with `rounded-lg border border-border shadow-card` and an optional title/action header row. Use it for any self-contained content block.

### Stat

`Stat` from `@stellariq/ui` renders a labelled metric with an optional percentage change. Labels use `text-xs uppercase tracking-[0.12em] text-muted`. Values use `font-display text-2xl font-bold tabular-nums`. Use it inside a grid container.

### Badge

Tones map to semantic states:

| Tone       | Background       | Text       | Use                    |
| ---------- | ---------------- | ---------- | ---------------------- |
| `neutral`  | `surface-raised` | `muted`    | Closed/inactive states |
| `positive` | `positive/15`    | `accent`   | Active, success        |
| `negative` | `negative/10`    | `negative` | Failed, closed         |
| `warning`  | `warning/15`     | `warning`  | Ended, caution         |
| `accent`   | `accent/10`      | `accent`   | Highlighted tag        |

Badges always render as `rounded-full` with a coloured dot.

### ProgressBar

The funding progress bar uses a gradient fill from `accent` to `positive`. It is always `rounded-full`. Use `size="lg"` (`h-3`) on campaign detail pages and `size="md"` (`h-2`) on campaign cards.

### Table

Table column headers are `text-[10px] uppercase tracking-wider text-muted`. Rows are `text-[13px] tabular-nums`. Sortable columns get a sort indicator (▲/▼). The whole table has `border-collapse`.

### EmptyState

A centred panel with a dashed border, a semibold title, and an optional hint. Use it in place of an empty table or list, not to signal an error.

### Spinner

`Spinner` from `@stellariq/ui` renders a teal spinner. Use it only while data is being fetched asynchronously. Set a meaningful `label` for screen readers.

---

## 10 Accessibility

- **Focus rings** are `outline: 2px solid var(--siq-accent); outline-offset: 2px`. This comes from `globals.css`; do not remove or override `:focus-visible`.
- **Text selection** highlights in a soft marigold (`rgba(242,180,65,0.4)`) matching the receipt accent.
- **Reduced motion** — the global rule in `globals.css` collapses all animation and transition durations to `0.001ms` when `prefers-reduced-motion: reduce` is set. Do not introduce animations that bypass this rule.
- Use `role="progressbar"` with `aria-valuenow`, `aria-valuemin`, and `aria-valuemax` on all ProgressBar instances (already implemented).
- Provide meaningful `aria-label` on all SVG charts.
- Use `role="alert"` for error messages that appear after user action, and `role="status"` for success confirmations.
- All interactive elements must be reachable by keyboard and must have a visible focus state.
