---
name: rectlint-craft
description: "Precision UI polish and visual restraint pass covering 4px/8px spacing rhythm, 45–75ch text measure, dark-mode surface hierarchy, restrained prefers-reduced-motion-safe animation, visible keyboard focus rings, and a final subtraction pass. When to use: after initial UI implementation or layout fixes when refining visual craft, hierarchy, spacing, dark mode, motion, or focus states. When NOT to use: choosing a visual direction from scratch (use rectlint-design), fixing hard DOM errors after edits (use rectlint-fix), running a read-only report (use rectlint-audit), pre-PR diff gating (use rectlint-pr-gate), or triaging false positives (use rectlint-triage)."
---

# rectlint-craft

Elevate working UI to restrained, high-craft precision without adding visual noise or breaking layout geometry.

## Checklist

1. **Spacing rhythm (`4px` / `8px` grid)**
   - Replace arbitrary values (`13px`, `19px`, `27px`) with consistent `4px` / `8px` multiples (`4, 8, 12, 16, 24, 32, 48, 64`).
   - Group related items tightly and widen separation between distinct sections (proximity over divider clutter).
   - Align baselines, icons, and card edges across rows.

2. **Readable text measure (`45–75ch`)**
   - Constrain body copy and long-form descriptions to `max-width: 60ch–68ch` (always within `45–75ch`).
   - Pair comfortable line height (`1.5–1.65` for body, `1.05–1.2` for display headings) with negative tracking only on large display type.

3. **Dark-mode surface hierarchy**
   - Never carelessly drop `#fff` text onto `#000` background. Step neutral surfaces (`canvas < raised < overlay`, e.g. `#0f0f11`, `#16161a`, `#1e1e24`) and soften primary ink (e.g. `#ececf0`) while keeping muted text at `>= 4.5:1` contrast.
   - Use subtle hairline borders or luminance shifts instead of heavy black drop shadows in dark mode.
   - Set `color-scheme: dark` on `<html>` (or dark container) so native controls and `rectlint`'s canvas fallback match.

4. **Restrained, purposeful motion**
   - Animate only `transform` and `opacity` for state changes (`120–220ms`, crisp ease-out).
   - No bouncy springs or gratuitous fade-up/scroll-reveal animations on every card or section.
   - Respect reduced motion:
     ```css
     @media (prefers-reduced-motion: reduce) {
       *, *::before, *::after {
         animation-duration: 0.01ms !important;
         transition-duration: 0.01ms !important;
       }
     }
     ```

5. **Keyboard focus rings**
   - Never remove focus outlines without a visible replacement.
   - Provide a consistent `:focus-visible` ring with `>= 3:1` contrast against adjacent surfaces and a clean `outline-offset` (e.g. `2px`) on every interactive control.

6. **Subtraction pass (mandatory)**
   - Walk each section and **remove at least one unnecessary border, shadow, divider, pill, or badge**.
   - Prefer whitespace, alignment, and type weight over nested boxes inside boxes.

## Verify Craft Did Not Regress

After polishing, re-run `rectlint` across viewports and dark mode:

```bash
npx rectlint <url-or-html-file> --viewports 375,768,1440 --dark --agent
```

If any error appears, hand off to `rectlint-fix` until exit code `0`.

## Summary

Report briefly:
- Spacing, measure, dark-mode, motion, and focus adjustments made.
- What visual clutter was removed during the subtraction pass.
- Final `rectlint` header line and exit code.
