---
name: rectlint-triage
description: "Investigate suspected rectlint false positives (such as intentional horizontal carousels, decorative overlaps, sr-only nodes, truncated text, or background-layered contrast warnings) before changing CSS so intentional UI is never broken to silence a finding. When to use: when a rectlint error or warning conflicts with deliberate design, triggers on inaccessible/decorative elements, or persists despite looking visually correct. When NOT to use: fixing clear layout bugs after edits (use rectlint-fix), running a full multi-viewport sweep (use rectlint-audit), or running pre-PR diff gating (use rectlint-pr-gate)."
---

# rectlint-triage

Classify whether a finding is a **real bug**, an **intentional pattern missing a standard CSS signal**, or a **rectlint limitation** — before altering any layout code.

## Guardrail

Do **NOT** hack around rectlint by adding `overflow: hidden` to `body`, hiding visible text, or inventing non-existent ignore flags/comments (rectlint has no ignore-comment or config-file suppression mechanism).

## Workflow

1. **Gather exact evidence** for the contested finding:
   - Run `npx rectlint <url-or-html-file> --json` (add `--viewports` / `--dark` to match) and inspect the matching `rule`, `selector`, `colorScheme`, `detail`, and `rect`.
   - Optionally capture `--screenshot` to confirm the element's actual rendered box.
2. **Locate the element and inspect computed CSS** in source (and ancestor chain for `overflow`, `position`, `background`, `clip`, `pointer-events`, `color-scheme`).
3. **Compare against rectlint's built-in false-positive guards**:

| Rule | Already Ignored by rectlint | Common False-Positive Cause & Safe Resolution |
| --- | --- | --- |
| `OVERFLOW_X` | Ancestors with `overflow-x: hidden\|clip\|auto\|scroll` (`right <= viewport + 1`), `position: fixed`, SVG internals | **Intentional carousel / wide table**: wrap in a container with `overflow-x: auto; max-width: 100%` so scrolling stays local instead of widening the document. |
| `CLIPPED_TEXT` | `text-overflow: ellipsis`, `-webkit-line-clamp` (non-`none`/`0`), `text-indent < -100px`, standard `sr-only` classes, `clip: rect(0,0,0,0)`, `clip-path: inset(50%\|100%)`, `abs/fixed <= 2x2px` with `overflow: hidden\|clip` | **Custom visually-hidden node**: add standard `sr-only` semantics (`clip-path: inset(50%)` or `rect(0, 0, 0, 0)` and `overflow: hidden`). **Intentional single-line truncation**: add `text-overflow: ellipsis` or `-webkit-line-clamp`. |
| `OVERLAP` | `position: absolute\|fixed\|sticky`, `pointer-events: none`, SVG internals, visually-hidden nodes, inline flow via `getClientRects()` | **Sticky navbar, decorative overlay, or badge**: ensure navbars use `position: sticky`/`fixed`, mark decorative layers `pointer-events: none`, and position badges with `position: absolute`. **Intentional negative-margin stack** (e.g. avatar group): verify visually; if intentional and non-blocking is not possible because `OVERLAP` is an error, document the trade-off before changing structure. |
| `BROKEN_IMAGE` | Hidden, visually-hidden, or zero-size images | **Wrong base URL, auth wall, or placeholder empty `src`**: verify the asset loads in headless Chromium without login; do not ship broken `<img>` tags in public pages. |
| `INTERCEPTED_CLICK` | Offscreen or overflow-clipped centers, disabled/`pointer-events: none` targets, target descendants (icons/spans), ancestor `<label>`/`label[for]`, `pointer-events: none` hit nodes | **Decorative scrim missing `pointer-events: none`**: add `pointer-events: none` so clicks pass through. **Floating banner/sticky header covering a control**: adjust spacing or `z-index` — do not silence real click blockers. |
| `TAP_TARGET` | Inline `<a>` inside `<p>` or `<li>`, `hidden` controls, checkbox/radio with `>= 40x40px` `<label>` | **Inline prose link outside `<p>`/`<li>`** (e.g. inside `<span>`/`<td>`/`<figcaption>`): warning only (exit `0`). Keep readable typography and document as accepted, or enlarge padding for standalone controls/icon buttons. |
| `LOW_CONTRAST` | Non-`none` `background-image` (gradients/images) on any ancestor, `disabled` / `aria-disabled="true"`, form controls, SVG, `opacity: 0` | **Text over sibling canvas/video/photo** or **dark theme without `color-scheme: dark` on `<html>`**: rectlint falls back to `#ffffff` (or `#121212` only when `color-scheme` includes `dark`). Declare `color-scheme: dark` where appropriate, add an explicit opaque/semi-opaque backdrop, or leave as an accepted warning (exit `0`). |
| `ASPECT_DISTORTION` | Unloaded/zero-size images, rendered width or height `< 24px`, `object-fit: cover\|contain\|scale-down`, distortion `<= 20%` | **Intentional `object-fit: fill` graphic/background texture** or **SVG stretched intentionally**: verify it isn't a warped logo/photo; switch to `object-fit: cover`/`contain`, or leave as an accepted warning (exit `0`). |

4. **Classify each contested finding**:
   - **Real bug** -> route back to `rectlint-fix` with the exact CSS cause.
   - **Semantic fix available** -> propose the minimal standards-compliant CSS change (e.g. `overflow-x: auto` wrapper, `pointer-events: none`, `clip-path: inset(50%)`, `text-overflow: ellipsis`, `color-scheme: dark`).
   - **Tool limitation / accepted warning** -> leave code untouched and record a one-line rationale so future runs do not break intentional UI.

## Output Format

For each finding, report:
- `RULE [viewport] selector` — verdict (`Real bug` | `Semantic fix` | `False positive — leave as-is`).
- Evidence (why rectlint fired based on the guard table above).
- Recommended action (exact CSS change, or explicit note to leave unchanged).
