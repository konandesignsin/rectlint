---
name: rectlint-motion
description: "Animation and micro-interaction craft skill enforcing GPU-composited properties (transform, opacity), crisp duration budgets (120–240ms for UI state, no >500ms card reveals), purposeful easing, interruptible transitions, and mandatory prefers-reduced-motion support. When to use: when adding or refining transitions, hover/active feedback, drawers, modals, tabs, disclosures, or page/state animations. When NOT to use: choosing colors/type/layout direction (use rectlint-design), spacing/measure/focus/subtraction polish (use rectlint-craft), responsive breakpoints or fluid sizing (use rectlint-responsive), or fixing static DOM errors (use rectlint-fix)."
---

# rectlint-motion

Keep motion functional, fast, and calm — every transition should clarify a state change, never stall or distract the user.

## 1. Composited Properties Only

- Animate **only** `transform`, `opacity`, and (sparingly) `clip-path`.
- Never animate layout or paint-heavy properties (`width`, `height`, `top`, `left`, `margin`, `padding`, `border-width`, `box-shadow`, or large `filter: blur()`).
- Prefer `transform: translate3d(...)` / `scale(...)` for menus, popovers, drawers, and active tab indicators.

## 2. Duration Budgets & Easing

| Interaction | Duration | Easing |
| --- | --- | --- |
| Hover, press, color/focus shift | `120–160ms` | `cubic-bezier(0.2, 0, 0, 1)` |
| Popover, tooltip, dropdown, tab switch | `150–200ms` | `cubic-bezier(0.2, 0, 0, 1)` |
| Drawer, modal, sheet, panel enter/exit | `180–240ms` | Enter: `ease-out`; exit: `140–180ms ease-in` |

Hard bans:
- No sluggish `> 500ms` entrance animations or staggered fade-ups on every card/section.
- No bouncy/elastic springs for utilitarian business or developer controls.
- No infinite pulsing, floating, or shimmer loops on static marketing elements (reserve loops for active loading indicators).

## 3. Interruptible & Non-Blocking States

- Prefer CSS `transition` over locked `@keyframes` for state toggles so rapid clicks reverse smoothly mid-flight.
- Keep enter/exit UI interactive immediately; never block clicks with lingering transparent exit overlays (verify with `INTERCEPTED_CLICK`).
- Use `transform-origin` anchored to the trigger (e.g. button corner for dropdowns), not arbitrary center zooms.
- Keep `will-change` scoped to active interactions; never apply `will-change: transform` globally.

## 4. Mandatory `prefers-reduced-motion` Support

Every stylesheet that introduces transitions or animations must neutralize non-essential motion for users who opt out:

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

For JavaScript-driven motion, gate with `window.matchMedia('(prefers-reduced-motion: reduce)').matches` and snap directly to the end state.

## 5. Verify After Changes

Check that transformed or animated overlays leave zero clipped text, overlaps, or blocked clicks:

```bash
npx rectlint <url-or-html-file> --agent
```

Switch to `rectlint-fix` if exit code is `1`.

## Summary

Report briefly:
- Interactions animated, exact properties (`transform`/`opacity`), durations, and easing.
- Confirmation of interruptibility and `prefers-reduced-motion` coverage.
- Any gratuitous animations removed.
