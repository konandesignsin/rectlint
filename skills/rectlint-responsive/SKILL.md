---
name: rectlint-responsive
description: "Mobile-first and fluid layout architecture skill enforcing clamp() fluid type and spacing, clean breakpoints and container queries, >=44x44px touch targets, min-width: 0 flex/grid truncation guards, safe-area padding, and mobile nav/table collapse rules engineered to pass rectlint at 375px and 1440px. When to use: when building or refactoring responsive grids, navbars, tables, sidebars, cards, or typography scales across mobile, tablet, and desktop. When NOT to use: choosing colors/aesthetic direction (use rectlint-design), microcopy edits (use rectlint-copy), animation tuning (use rectlint-motion), stress-testing data edge cases/keyboard/zoom (use rectlint-harden), or quick bug loops (use rectlint-fix)."
---

# rectlint-responsive

Architect layouts mobile-first from `375px` up to `1440px+` so `OVERFLOW_X`, `CLIPPED_TEXT`, `OVERLAP`, and `TAP_TARGET` never occur by design.

## 1. Viewport, Safe Areas & Fluid Base

- Require `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` on HTML documents.
- Pad sticky/fixed edge bars with safe-area insets:
  ```css
  padding-inline: max(1rem, env(safe-area-inset-left)) max(1rem, env(safe-area-inset-right));
  padding-bottom: max(1rem, env(safe-area-inset-bottom));
  ```
- Set `box-sizing: border-box` globally and `img, video, svg { max-width: 100%; height: auto; }` (preserve aspect ratios).

## 2. Fluid Typography & Spacing (`clamp()`)

Scale smoothly instead of jumping abruptly across breakpoints:

- Hero display: `font-size: clamp(1.875rem, 4vw + 0.75rem, 3.25rem);`
- Section heading: `font-size: clamp(1.375rem, 2vw + 0.75rem, 2rem);`
- Section vertical padding: `padding-block: clamp(2.5rem, 6vw, 5rem);`
- Outer gutter: `padding-inline: clamp(1rem, 4vw, 2rem);`
- Keep body copy readable (`1rem` minimum; never shrink body below `14px` on mobile).

## 3. Clean Breakpoints & Container Queries

- Write base styles for `375px` single-column flow; enhance upward with `min-width` queries (e.g. `48rem` / `768px`, `64rem` / `1024px`, `80rem` / `1280px`).
- Avoid hardcoding desktop pixel widths (`width: 960px`, `min-width: 600px`) on layout containers; use `width: 100%; max-width: ...`.
- Prefer `@container` queries (`container-type: inline-size`) for reusable cards/widgets placed in sidebars or grids of varying width.

## 4. Flex/Grid Overflow & Truncation Guards

- Put `min-width: 0` (`min-w-0` in Tailwind) on flex/grid children that hold long text, URLs, code, or nested scrollable tables — CSS defaults to `min-width: auto` and blows past `375px`.
- Use `grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr))` so grids never overflow narrow viewports.
- Never slap `overflow: hidden` on `html`/`body` to mask a wide child; constrain the offending container instead.

## 5. Touch Targets (`>= 44x44px`)

- Size standalone interactive controls (buttons, nav links, icon toggles, close buttons, inputs) to at least `44x44px` on mobile (`rectlint` warns below `40x40px`; targeting `44x44px` clears iOS/WCAG comfortably).
- Keep `>= 8px` gap between adjacent touch targets.

## 6. Mobile Nav & Data Table Collapse

- **Navigation**: keep primary header links concise; below `768px`, collapse secondary links into a keyboard-accessible disclosure/menu button (`>= 44x44px`) or horizontal `overflow-x: auto` tab strip. Never let header items collide or wrap awkwardly onto controls.
- **Tables & wide strips**: wrap data tables in `overflow-x: auto; max-width: 100%` (scoped local scroll, never page scroll) or switch narrow viewports to stacked label/value cards with `data-label` headings.

## 7. Verify Across Breakpoints

```bash
npx rectlint <url-or-html-file> --viewports 375,768,1440 --agent
```

Confirm exit code `0` with zero `OVERFLOW_X`, `CLIPPED_TEXT`, `OVERLAP`, `TAP_TARGET`, or `ASPECT_DISTORTION` findings.
