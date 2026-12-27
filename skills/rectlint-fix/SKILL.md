---
name: rectlint-fix
description: "Auto-run deterministic rectlint layout checks after UI, HTML, CSS, or frontend component edits, map each selector and pixel delta back to source, fix the underlying CSS/markup, and loop up to 3 times until exit code 0. When to use: automatically after editing templates, stylesheets, layout components, or responsive styles. When NOT to use: backend-only changes, tests/docs-only edits, read-only layout audits (use rectlint-audit), pre-PR diff gates (use rectlint-pr-gate), or investigating suspected false positives (use rectlint-triage)."
---

# rectlint-fix

Verify and fix real visual layout bugs immediately after frontend edits using deterministic DOM geometry instead of guessing from screenshots.

## Workflow

1. **Ensure a reachable target** — use the edited local `.html` file path or the running dev server URL (e.g. `http://localhost:3000/pricing`). Never start a long-lived server unnecessarily if one is already running.
2. **Run rectlint in agent mode**:
   ```bash
   npx rectlint <url-or-html-file> --agent
   ```
   Add `--dark` if you edited dark-mode tokens or color styles. Add `--viewports 375,768,1440` if you changed responsive breakpoints. Add `--screenshot` only when bounding-box context is unclear.
3. **Parse the output** (exit `0` = pass, `1` = layout errors, `2` = CLI/file/browser error):
   ```text
   RECTLINT_FAIL | <errors> errors | <warnings> warnings | <scans> scans
   RULE | [viewport] selector | delta | detail | FIX: hint
   ```
   - On exit `2`, fix the target path, start the dev server, or report the missing browser (`npx playwright-core install chromium`) and stop. Do not retry blindly.
4. **Map each finding back to source**:
   - Use the selector's tag, `#id`, `.class` tokens, and `detail` text (e.g. `src="..."`, colors, dimensions) to locate the exact component, template, or CSS rule.
   - Use the pixel `delta` and `[viewport]` tag (`[375px]`, `[1440px]`, `[375px dark]`) to identify which media query, spacing token, or fixed dimension causes the fault.
5. **Fix the underlying CSS or markup** — never hide bugs with blanket `overflow: hidden` on `body`/`html` or brittle `!important` hacks:
   - `OVERFLOW_X` (error): replace fixed `width`/`min-width` with `max-width: 100%`, `min-width: 0` on flex/grid children, responsive wrapping, or `overflow-x: auto` on an intentional scroller.
   - `CLIPPED_TEXT` (error): allow wrapping, remove tight fixed `height`, increase container space, or use `text-overflow: ellipsis` / `-webkit-line-clamp` when truncation is intentional.
   - `OVERLAP` (error): remove colliding negative margins, fix grid/flex placement, or increase spacing between siblings.
   - `BROKEN_IMAGE` (error): fix the asset path/URL or provide a valid fallback asset.
   - `INTERCEPTED_CLICK` (error): adjust `z-index`, move the blocking overlay out of the hit area, or add `pointer-events: none` to decorative layers.
   - `TAP_TARGET` (warn, `<= 480px`): raise control size or padding to at least `40x40px`.
   - `LOW_CONTRAST` (warn): adjust text or background color to meet WCAG AA (`>= 4.5:1` normal, `>= 3.0:1` large `>= 24px` or `>= 18.66px` bold).
   - `ASPECT_DISTORTION` (warn): add `object-fit: cover`/`contain` or adjust `width`/`height` so rendered ratio stays within 20% of the image's natural ratio.
6. **Re-run and bound the loop** — re-run the exact same `npx rectlint` command after applying fixes.
   - Stop immediately on exit code `0` (`RECTLINT_PASS`).
   - Stop after **3 total fix attempts**. Do not loop endlessly.
   - If a finding looks intentional (carousel, decorative overlap, `sr-only`), pause and switch to `rectlint-triage` instead of breaking working UI to silence it.

## Final Report

Report briefly:
- Target URL/file and final `RECTLINT_PASS` / `RECTLINT_FAIL` header line.
- Files changed and which rules/selectors were fixed.
- Any remaining warnings or unresolved items after 3 attempts, with next steps.
