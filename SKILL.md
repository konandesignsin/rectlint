---
name: rectlint
description: Run deterministic visual layout checks after frontend/UI edits and fix all reported issues until RECTLINT_PASS.
---

# rectlint

Use `rectlint` after creating or modifying HTML, CSS, or frontend components to catch real layout bugs deterministically before finishing.

## Workflow

1. Ensure the page is reachable via a local `.html` file path or running dev server URL (for example `http://localhost:3000`).
2. Run:
   ```bash
   npx rectlint <url-or-html-file> --agent
   ```
   Optional flags:
   - `--dark` to scan both light and dark `colorScheme` modes (catches dark-mode contrast regressions).
   - `--screenshot` to save annotated full-page PNGs with numbered bounding boxes in `.rectlint/`.
   - `--viewports 375,768,1440` to check additional breakpoints.
3. Read the compact output. Each line follows:
   ```text
   RULE | [viewport] selector | delta | detail | FIX: hint
   ```
4. Fix every reported error (`OVERFLOW_X`, `CLIPPED_TEXT`, `OVERLAP`, `BROKEN_IMAGE`, `INTERCEPTED_CLICK`) and address warnings (`TAP_TARGET`, `LOW_CONTRAST`, `ASPECT_DISTORTION`) in the source files.
5. Re-run `npx rectlint <url-or-html-file> --agent` and loop until the first line is `RECTLINT_PASS` and the exit code is `0`.

## Exit Codes

- `0`: Pass (`errors === 0`, warnings may still be listed).
- `1`: Fail (one or more layout errors found).
- `2`: Usage error, missing target file, or no Chromium-based browser available.
