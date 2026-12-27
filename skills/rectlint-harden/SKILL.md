---
name: rectlint-harden
description: "Edge-case and production resilience pass verifying long unbroken strings, missing images/avatars, 0-item empty states, dense multi-row lists, loading skeletons, 200% browser zoom reflow, and full keyboard navigation (Tab, Shift+Tab, Enter, Escape). When to use: before shipping interactive features, data views, forms, modals, or dashboards to catch real-world states beyond happy-path mock data. When NOT to use: initial visual direction (use rectlint-design), microcopy rewriting (use rectlint-copy), responsive grid design (use rectlint-responsive), animation polish (use rectlint-motion), or diff-only PR gating (use rectlint-pr-gate)."
---

# rectlint-harden

Test and harden UI against messy production data, slow networks, zoom scaling, and keyboard-only interaction — not just ideal demo content.

## Edge-Case Matrix

Work through every applicable state in the view:

1. **Long & unbroken strings**
   - Test 60-character usernames, URLs without spaces, hyphenated German/compound words, and large numbers (`$12,345,678.90`, `999,999+`).
   - Guard text containers with `min-width: 0`, `overflow-wrap: anywhere` (for URLs/IDs), or intentional `text-overflow: ellipsis` + accessible `title`/detail view.
   - Confirm sibling actions/badges are not pushed offscreen or into `OVERLAP`.

2. **Missing images & avatars**
   - Verify broken/absent `src` values degrade cleanly to an initials avatar, subtle monochrome placeholder, or collapsed frame with reserved aspect ratio (`aspect-ratio` + `object-fit: cover`).
   - Never leave visible `<img>` elements with `naturalWidth === 0` (`BROKEN_IMAGE`).

3. **0-item empty states**
   - Check lists, tables, search results, and filtered views with zero items.
   - Keep container height balanced and render a specific empty message + single primary recovery action (no blank white void or orphaned headers).

4. **Dense multi-row lists & pagination**
   - Verify behavior with 50–100 rows or long stacked items (sticky headers don't cover row controls, row borders stay aligned, scroll stays scoped without widening the document).
   - Check extreme variance: 1 short item beside a 5-line item in the same card grid (`align-self` / consistent footer placement).

5. **Loading skeletons & layout shift**
   - Match skeleton dimensions, aspect ratios, and line counts to real rendered content so content arrival does not jump controls under the cursor.
   - Keep loading indicators subtle (`rectlint-motion`) and announce async updates with `aria-busy` / `aria-live="polite"` where relevant.

6. **200% zoom reflow**
   - Simulate 200% zoom on desktop by scanning at `720px` width (half of `1440px`) and checking `375px` mobile:
     ```bash
     npx rectlint <url-or-html-file> --viewports 375,720,1440 --agent
     ```
   - Ensure text remains readable, nav controls remain reachable, and nothing clips or forces horizontal scrolling.

7. **Full keyboard navigation**
   - Step through the page using `Tab` and `Shift+Tab`: logical DOM order, visible `:focus-visible` ring on every control, zero focus traps outside open modals.
   - Verify `Enter` / `Space` activates buttons/links/toggles and `Escape` closes modals, drawers, popovers, and menus — returning focus to the trigger element.

## Guardrail

Do not leave synthetic stress-test text or broken mock URLs committed in production files after checking; use temporary fixtures or revert test data before finishing.

## Summary

Report briefly:
- Edge cases tested and resilience fixes applied (string wrapping, fallbacks, empty/loading states, zoom, keyboard).
- Final `rectlint --viewports 375,720,1440 --agent` result line.
- Any untested states (e.g. live backend error responses) flagged clearly.
