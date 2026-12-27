---
name: rectlint-craft
description: "Precision UI polish and visual restraint pass covering 4px/8px spacing rhythm, 45–75ch text measure, dark-mode surface hierarchy, visible keyboard focus rings, and a final subtraction pass. When to use: after initial UI implementation or layout fixes when refining visual craft, hierarchy, spacing, dark mode, or focus states. When NOT to use: choosing a visual direction from scratch (use rectlint-design), animations or transitions (use rectlint-motion), microcopy writing (use rectlint-copy), responsive breakpoints (use rectlint-responsive), edge-case resilience (use rectlint-harden), fixing hard DOM errors (use rectlint-fix), read-only audits (use rectlint-audit), pre-PR diff gating (use rectlint-pr-gate), or triaging false positives (use rectlint-triage)."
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

4. **Keyboard focus rings**
   - Never remove focus outlines without a visible replacement.
   - Provide a consistent `:focus-visible` ring with `>= 3:1` contrast against adjacent surfaces and a clean `outline-offset` (e.g. `2px`) on every interactive control.

5. **Subtraction pass (mandatory)**
   - Walk each section and **remove at least one unnecessary border, shadow, divider, pill, or badge**.
   - Prefer whitespace, alignment, and type weight over nested boxes inside boxes.

For transitions and reduced-motion rules, use `rectlint-motion`.

## Verify Craft Did Not Regress

After polishing, re-run `rectlint` across viewports, dark mode, and opt-in craft checks:

```bash
npx rectlint <url-or-html-file> --viewports 375,768,1440 --dark --craft --agent
```

`--craft` surfaces 5 advisory warnings (`WIDE_MEASURE`, `TINY_TEXT`, `FONT_SOUP`, `MISSING_FOCUS_RING`, `SLOP_COPY`) without altering default layout/accessibility runs. If any error appears, hand off to `rectlint-fix` until exit code `0`.

## Summary

Report briefly:
- Spacing, measure, dark-mode, and focus adjustments made.
- What visual clutter was removed during the subtraction pass.
- Final `rectlint` header line and exit code.
