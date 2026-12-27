---
name: rectlint-design
description: "Anti-AI-slop frontend design skill that establishes a concise design contract (color tokens, typography scale, grid/alignment plan, and domain-matched direction) before writing UI code, bans generic LLM visual clichés, enforces plain-English microcopy, and hands off to rectlint for deterministic verification. When to use: when building new pages, landing pages, dashboards, marketing views, or major visual redesigns from scratch. When NOT to use: small bug fixes or CSS tweaks without redesign (use rectlint-fix), polish passes on already-built UI (use rectlint-craft), read-only audits (use rectlint-audit), pre-PR gates (use rectlint-pr-gate), or false-positive triage (use rectlint-triage)."
---

# rectlint-design

Ship intentional, domain-grounded interfaces instead of generic AI templates — then verify the rendered DOM deterministically with `rectlint`.

## 1. Write a Design Contract First

Before generating HTML, CSS, or component markup, output a short design contract (6–10 lines max):

- **Direction**: One concrete aesthetic matched to the product domain (e.g. *crisp monochrome developer docs*, *warm editorial magazine*, *compact high-density ops console*, *clinical fintech ledger*).
- **Color tokens (4–6 named CSS variables)**: `bg`, `surface`, `ink`, `muted`, `border`, and one restrained `accent` (plus dark-mode values if themed). Ensure text tokens meet WCAG AA (`>= 4.5:1` normal, `>= 3.0:1` large).
- **Typefaces & scale roles**: Pair at most 2 typefaces (display/UI + optional mono for code/metrics) with clear roles for display, section heading, body, and label.
- **Grid & alignment plan**: Max container width, column structure at `375px` / `768px` / `1440px`, and deliberate alignment (left-aligned editorial/app vs purposeful centered hero).

Keep the contract brief and execute it faithfully.

## 2. Hard Bans (Zero AI Slop)

Never default to these generic LLM clichés unless the user explicitly demands them:

- Purple/indigo gradient heroes or neon-on-black "cyber" backgrounds.
- Gratuitous glassmorphism, heavy `backdrop-filter` blur panels, or ambient glow blobs.
- Centered `"badge pill + gradient headline + 3 equal icon cards"` SaaS templates.
- Inconsistent border radii (mixing pill, `4px`, `12px`, and `24px` corners on peer elements).
- Single-word italic, underlined, or gradient-colored headline gimmicks.
- Generic AI marketing filler: `"Elevate"`, `"Supercharge"`, `"Revolutionize"`, `"Seamless"`, `"Next-gen"`, `"Unlock the power of"`.

## 3. UI Microcopy Rules

- **Plain English**: State what the product does, concretely, in short sentences.
- **Active-verb CTAs**: Name the outcome (`Create workspace`, `Export CSV`, `Run check`), not vague hype (`Get started`, `Learn more` everywhere, `Dive in`).
- **Specific states**: Empty and error states must explain what happened and the single next action to take.
- **Sentence case**: Use sentence case for headings, buttons, and labels instead of loud `ALL-CAPS` micro-headers.

## 4. Layout & Asset Hygiene

- Pick one border-radius family and one surface/border grammar across the page.
- Set explicit image dimensions or `object-fit: cover` / `contain` to preserve natural aspect ratios.
- Give interactive controls `>= 40x40px` touch area on mobile and never layer non-interactive scrims without `pointer-events: none`.
- Build responsive layouts mobile-first (`max-width: 100%`, `min-width: 0` on flex/grid children, wrapping navs).

## 5. Verify with rectlint (Required Handoff)

Once the UI is built and reachable (local `.html` file or dev server URL), immediately verify it:

```bash
npx rectlint <url-or-html-file> --agent
```

Add `--dark` when theming is included and `--viewports 375,768,1440` for multi-breakpoint pages. If errors appear, switch to `rectlint-fix` until exit code `0`. Before finishing, run `rectlint-craft` for spacing, measure, focus, and subtraction polish.
