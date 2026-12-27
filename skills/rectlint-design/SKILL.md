---
name: rectlint-design
description: "Anti-AI-slop frontend design skill that selects a domain-matched aesthetic anchor from references/anchors.md, locks color tokens, typography scale, and grid alignment into a brief design contract before coding, bans generic LLM clichés, and hands off to rectlint for deterministic verification. When to use: when building new pages, landing pages, dashboards, marketing views, or major visual redesigns from scratch. When NOT to use: small bug fixes (use rectlint-fix), polish passes (use rectlint-craft), microcopy rewriting (use rectlint-copy), animation tuning (use rectlint-motion), responsive refactoring (use rectlint-responsive), edge-case checks (use rectlint-harden), audits (use rectlint-audit), PR gates (use rectlint-pr-gate), or false-positive triage (use rectlint-triage)."
---

# rectlint-design

Ship intentional, domain-grounded interfaces instead of generic AI templates — then verify the rendered DOM deterministically with `rectlint`.

## 1. Pick an Anchor & Write a Design Contract First

Before generating HTML, CSS, or component markup, read [`references/anchors.md`](./references/anchors.md) and choose **one** domain-matched aesthetic anchor (*Swiss Editorial*, *Industrial Monochrome*, *Precision SaaS*, *Warm Editorial*, *Technical Docs*, or *Hardware Spec*).

Output a short design contract (6–10 lines max) locking those tokens in before coding:

- **Anchor & direction**: Selected anchor name matched to the product domain.
- **Color tokens (4–6 named CSS variables)**: Lock `--bg`, `--surface`, `--ink`, `--muted`, `--border`, and one restrained `--accent` from `references/anchors.md` (only swap `--accent` when the brand requires it; keep WCAG AA `>= 4.5:1` for text).
- **Typefaces & scale roles**: Pair at most 2 typefaces (display/UI + optional mono for code/metrics) with clear roles for display, section heading, body, and label.
- **Grid, radius & alignment plan**: Radius/shadow rule from the chosen anchor, max container width, column structure at `375px` / `768px` / `1440px`, and deliberate alignment (left-aligned editorial/app vs purposeful centered hero).

## 2. Hard Bans (Zero AI Slop)

Never default to these generic LLM clichés unless the user explicitly demands them:

- Purple/indigo gradient heroes or neon-on-black "cyber" backgrounds.
- Gratuitous glassmorphism, heavy `backdrop-filter` blur panels, or ambient glow blobs.
- Centered `"badge pill + gradient headline + 3 equal icon cards"` SaaS templates.
- Inconsistent border radii (mixing pill, `4px`, `12px`, and `24px` corners on peer elements).
- Single-word italic, underlined, or gradient-colored headline gimmicks.
- Generic AI marketing filler (`"Elevate"`, `"Supercharge"`, `"Revolutionize"`, `"Seamless"` — use `rectlint-copy` for full microcopy rules).

## 3. Composable Handoffs

Keep design concerns clean and non-overlapping:
- **Copy**: follow `rectlint-copy` for headings, active-verb CTAs, and error/empty/loading states.
- **Responsive**: follow `rectlint-responsive` for `clamp()` scales, `min-width: 0` guards, `>= 44x44px` touch targets, and mobile collapse rules.
- **Motion**: follow `rectlint-motion` for `120–240ms` composited transitions and `prefers-reduced-motion`.
- **Polish & resilience**: run `rectlint-craft` for spacing/measure/dark-mode/subtraction polish and `rectlint-harden` for messy-data, zoom, and keyboard checks.

## 4. Verify with rectlint (Required Handoff)

Once the UI is built and reachable (local `.html` file or dev server URL), verify it immediately:

```bash
npx rectlint <url-or-html-file> --agent
```

Add `--dark` when theming is included and `--viewports 375,768,1440` for multi-breakpoint pages. If errors appear, switch to `rectlint-fix` until exit code `0`.
