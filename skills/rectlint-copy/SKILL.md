---
name: rectlint-copy
description: "Anti-slop UI microcopy and UX writing skill that bans generic AI marketing filler, enforces sentence case, active-verb CTAs, concise scannable headings, and specific error, empty, and loading states. When to use: when writing or editing headings, hero copy, buttons, nav labels, form hints, tooltips, empty states, loading text, or error messages. When NOT to use: choosing color palettes, typography, or layout grids (use rectlint-design), tuning spacing or dark-mode contrast (use rectlint-craft), implementing animation (use rectlint-motion), or fixing DOM geometry bugs (use rectlint-fix)."
---

# rectlint-copy

Write plain, concrete, human UI copy that helps the user act — zero hype, zero filler, zero ALL-CAPS shouting.

## 1. Banned AI Marketing Filler

Never write these words or phrases (or close paraphrases) unless quoted directly from user requirements:

- `"Elevate"`, `"Supercharge"`, `"Seamless"`, `"Revolutionize"`, `"Unlock the power"`
- `"Next-gen"`, `"Game-changing"`, `"Cutting-edge"`, `"Effortless"`, `"Empower"`
- `"Transform the way you..."`, `"Built for modern teams"`, `"Dive in"`, `"All-in-one platform"`
- Empty qualifiers (`"simply"`, `"just"`, `"easily"`, `"blazingly fast"`) — replace with a concrete fact or number.

## 2. Headings & Scannable Structure

- **One idea per heading**: state what the product or section actually does, not a vague metaphor.
- **Short and scannable**: target 4–9 words for hero headings, 2–5 words for section headings, and 1–2 short lines for subheads.
- **Sentence case everywhere**: use sentence case for headings, buttons, tabs, form labels, and table headers. Reserve uppercase only for real acronyms (`API`, `CSV`, `URL`, `SLA`).
- **Lead with the user's noun/task**: `"Billing invoices"` beats `"Invoice management experience"`.

## 3. Active-Verb CTAs

- Pair a clear verb with the exact object/outcome:
  - Good: `Create API key`, `Export CSV`, `Run check`, `Save changes`, `Invite teammate`.
  - Avoid: `Submit`, `OK`, `Click here`, `Get started` repeated on every section, `Learn more` without context.
- Keep button labels to 1–3 words so they stay crisp on `375px` viewports and don't trigger wrapping or `CLIPPED_TEXT`.
- Use matching verbs across trigger and confirmation dialog (`Delete project` -> dialog button `Delete project`).

## 4. Specific Error, Empty & Loading States

- **Error states** — state **(1) what failed**, **(2) why** (if known), and **(3) how to fix it**:
  - Good: `Couldn't save webhook: URL must start with https://. Update the URL and retry.`
  - Bad: `Oops! Something went wrong. Please try again.`
- **Empty states** — state what lives here and offer one direct next action:
  - Good: `No API keys yet. Create a key to authenticate CLI requests.` + `Create API key`.
  - Bad: `Nothing to see here!`
- **Loading states** — name the action in progress without fake enthusiasm:
  - Good: `Scanning 375px and 1440px…` / `Saving changes…`
  - Bad: `Working our magic…`

## 5. Verify Copy Fits the Layout

Longer labels can break mobile headers, buttons, and cards. After rewriting copy, run:

```bash
npx rectlint <url-or-html-file> --viewports 375,1440 --agent
```

Check specifically for `CLIPPED_TEXT`, `OVERFLOW_X`, and `OVERLAP`.

## Summary

Report briefly:
- Filler phrases removed and key copy replacements (before -> after).
- Error/empty/loading states tightened.
- Final `rectlint` header line if UI copy was applied to a reachable page.
