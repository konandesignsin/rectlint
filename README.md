<div align="center">

# RECTLINT

**Anti-slop frontend design + deterministic DOM verification for AI coding agents.**

[![CI](https://img.shields.io/github/actions/workflow/status/konandesignsin/rectlint/ci.yml?branch=main&style=flat-square&label=CI&color=111111&labelColor=f4f4f5)](https://github.com/konandesignsin/rectlint/actions/workflows/ci.yml)
[![Dependencies](https://img.shields.io/badge/dependencies-1-111111?style=flat-square&labelColor=f4f4f5)](./package.json)
[![LLM Tokens](https://img.shields.io/badge/LLM_tokens-0-111111?style=flat-square&labelColor=f4f4f5)](#why-rectlint)
[![License](https://img.shields.io/badge/license-MIT-111111?style=flat-square&labelColor=f4f4f5)](./LICENSE)

<br />

<img src="./docs/preview.png" alt="rectlint catching layout bugs" width="100%" />

</div>

---

## Why rectlint

- **Complete design + verification suite** — pairs 4 design/craft skills (`rectlint-design`, `rectlint-craft`, `rectlint-motion`, `rectlint-copy`) with 6 engineering/verification skills (`rectlint-responsive`, `rectlint-harden`, `rectlint-fix`, `rectlint-audit`, `rectlint-pr-gate`, `rectlint-triage`) and progressive-disclosure aesthetic anchors (`references/anchors.md`).
- **Zero LLM cost** — pure deterministic DOM geometry and WCAG math running locally in headless Chromium. No vision API calls, no flaky screenshot guesses, no per-turn token burn.
- **Zero browser bloat** — single runtime dependency (`playwright-core`). Auto-detects system Chrome or Edge before falling back to Playwright Chromium, reusing one browser instance across viewports.
- **Zero false-positive noise** — every rule skips intentional CSS patterns (`text-overflow: ellipsis`, `sr-only`, sticky/fixed/absolute elements, `pointer-events: none`, inline links inside `<p>`/`<li>`, `object-fit: cover|contain|scale-down`, and text layered over `background-image`).
## Quick Start

<<<<<<< HEAD
Run directly against any local dev server, HTML file, or URL (no repo clone needed):
=======
Run directly against your local dev server with zero cloning:

```bash
# Compact, token-efficient output for AI coding agents
npx rectlint http://localhost:3000 --agent

# Include opt-in anti-slop DOM craft warnings
npx rectlint http://localhost:3000 --craft --agent

# Save annotated full-page screenshots to .rectlint/375.png and .rectlint/1440.png
npx rectlint http://localhost:3000 --screenshot

# Install the 10-skill suite into .agents/skills/ and .claude/skills/
npx rectlint init
```

Or try the local demo fixture:
>>>>>>> 2b1680c (docs: lead Quick Start with npx and add requirements/license)

```bash
# Compact, token-efficient output for AI coding agents
npx rectlint http://localhost:3000 --agent

# Include opt-in anti-slop DOM craft warnings
npx rectlint http://localhost:3000 --craft --agent

# Save annotated full-page screenshots to .rectlint/
npx rectlint http://localhost:3000 --screenshot

# Install the 10-skill pack into .agents/skills/ and .claude/skills/
npx rectlint init

git clone [https://github.com/konandesignsin/rectlint](https://github.com/konandesignsin/rectlint) && cd rectlint
npm install && npm run build
npx rectlint demo/broken.html --agent

``` 
```text
RECTLINT_FAIL | 9 errors | 5 warnings | 2 scans
OVERFLOW_X | [375px] div#benchmark-strip | +105px | right=480px > viewport=375px (doc scrollWidth=480px) | FIX: Use max-width: 100%, remove fixed width/min-width, or wrap in overflow-x: auto
CLIPPED_TEXT | [375px] div#release-ticker | +106px | horizontal overflow 106px > 3px threshold (box 210x32px) | FIX: Allow wrapping, increase container size, or add text-overflow: ellipsis if intentional
OVERLAP | [375px] div#plan-sla-note | 285x18px | div#plan-price-row collides with div#plan-sla-note (285x18px > 6px) | FIX: Remove negative margin, fix grid placement, or increase spacing between siblings
BROKEN_IMAGE | [375px] img#dashboard-preview | 0x0 natural | src="./assets/missing-preview.png" naturalWidth=0 | FIX: Verify the image path/URL responds cleanly or provide a fallback
TAP_TARGET | [375px] button#copy-cmd-btn | 28x28px | size 28x28px < 40x40px | FIX: Increase width/height or padding to at least 40x40px
LOW_CONTRAST | [375px] p#billing-footnote | 2.06:1 | #b4b4bc on #ffffff (2.06:1 < 4.5:1) | FIX: Adjust text or background color to achieve >= 4.5:1 contrast
INTERCEPTED_CLICK | [375px] button#claim-credit-btn | blocked | button#claim-credit-btn blocked by div#hero-promo-scrim at (93,518) | FIX: Adjust z-index, reposition the overlapping element, or add pointer-events: none to decorative overlays
ASPECT_DISTORTION | [375px] img#attestation-seal | +100% | natural 2.00:1 (200x100) vs rendered 1.00:1 (120x120px) | FIX: Add object-fit: cover/contain or adjust width/height to preserve natural aspect ratio
CLIPPED_TEXT | [1440px] div#release-ticker | +106px | horizontal overflow 106px > 3px threshold (box 210x32px) | FIX: Allow wrapping, increase container size, or add text-overflow: ellipsis if intentional
OVERLAP | [1440px] div#plan-sla-note | 390x18px | div#plan-price-row collides with div#plan-sla-note (390x18px > 6px) | FIX: Remove negative margin, fix grid placement, or increase spacing between siblings
BROKEN_IMAGE | [1440px] img#dashboard-preview | 0x0 natural | src="./assets/missing-preview.png" naturalWidth=0 | FIX: Verify the image path/URL responds cleanly or provide a fallback
LOW_CONTRAST | [1440px] p#billing-footnote | 2.06:1 | #b4b4bc on #ffffff (2.06:1 < 4.5:1) | FIX: Adjust text or background color to achieve >= 4.5:1 contrast
INTERCEPTED_CLICK | [1440px] button#claim-credit-btn | blocked | button#claim-credit-btn blocked by div#hero-promo-scrim at (473,484) | FIX: Adjust z-index, reposition the overlapping element, or add pointer-events: none to decorative overlays
ASPECT_DISTORTION | [1440px] img#attestation-seal | +100% | natural 2.00:1 (200x100) vs rendered 1.00:1 (120x120px) | FIX: Add object-fit: cover/contain or adjust width/height to preserve natural aspect ratio
```

When `--screenshot` is enabled, annotated PNGs are saved per viewport and color scheme under `.rectlint/` (for example `.rectlint/375.png`, `.rectlint/1440.png`, and `.rectlint/375-dark.png` with `--dark`).

## Agent Skills

Install the 10-skill Frontend Design + Deterministic Verification suite (including nested `references/anchors.md`) with zero extra dependencies:

```bash
# Install all 10 skills into both .agents/skills/ and .claude/skills/
npx rectlint init

# Filter by target directory or skill subset
npx rectlint init --claude        # .claude/skills/ only
npx rectlint init --agents        # .agents/skills/ only
npx rectlint init --design-only   # design, craft, motion, copy
npx rectlint init --lint-only     # responsive, harden, fix, audit, pr-gate, triage
npx rectlint init --force         # overwrite existing modified files
```

Or install via the cross-agent skills CLI:

```bash
npx skills add konandesignsin/rectlint
```

### Suite Architecture

1. **Design & craft (`--design-only`)** — pick an anchor from `skills/rectlint-design/references/anchors.md`, lock tokens before coding, sharpen copy and motion, and subtract visual noise.
2. **Engineering & resilience (`--lint-only`)** — build fluid mobile-first layouts and stress-test real-world data, zoom, and keyboard states.
3. **Deterministic DOM verification (`--lint-only`)** — run headless Chromium geometry checks, audit multi-viewport regressions, gate PRs, and triage false positives.

| Skill | Track | Trigger | What it does |
| --- | --- | --- | --- |
| `rectlint-design` | Design | New UI / redesign | Picks an anchor from `references/anchors.md`, locks tokens in a contract, bans AI-slop clichés |
| `rectlint-craft` | Design | Polish pass | Enforces `4px`/`8px` rhythm, `45–75ch` measure, dark-mode hierarchy, focus rings, subtraction pass; verifies with `--craft` |
| `rectlint-motion` | Design | Animation / states | GPU-composited `transform`/`opacity`, `120–240ms` budgets, interruptibility, `prefers-reduced-motion` |
| `rectlint-copy` | Design | UI writing | Bans AI filler, enforces sentence case, active-verb CTAs, specific error/empty/loading states |
| `rectlint-responsive` | Engineering | Fluid layout | `clamp()` scales, container queries, `>= 44x44px` targets, `min-width: 0` guards, safe-area padding |
| `rectlint-harden` | Engineering | Resilience pass | Long strings, missing images, 0-item empty states, dense lists, skeletons, 200% zoom, keyboard nav |
| `rectlint-fix` | Verify | Auto after UI/CSS edits | Runs `--agent`, maps selectors + deltas to source, fixes root CSS/markup, loops up to 3 times |
| `rectlint-audit` | Verify | Manual | Read-only sweep across `375px`, `768px`, and `1440px` in light + `--dark` mode with `--craft` |
| `rectlint-pr-gate` | Verify | Manual (`disable-model-invocation: true`) | Checks `git diff` for changed routes/views, runs `rectlint`, fails pre-PR checks on regressions |
| `rectlint-triage` | Verify | Manual | Investigates suspected false positives against built-in guards so intentional UI stays intact |

Default install targets: `.agents/skills/` (Cursor, Codex, Copilot, Gemini CLI) and `.claude/skills/` (Claude Code). Existing modified files (including nested `references/` files) are preserved unless `--force` is passed. The legacy root [`SKILL.md`](./SKILL.md) remains intact for single-file setups.

## Rules

Default scans run **8 deterministic layout and accessibility rules** (5 errors, 3 warnings). Pass `--craft` to enable **5 additional warning-level craft checks** (13 rules total) without adding noise to default runs.

### Default Rules (8)

| Rule | Severity | Condition | False-Positive Guards |
| --- | --- | --- | --- |
| `OVERFLOW_X` | `error` | `documentElement.scrollWidth > innerWidth + 1` | Ignores elements clipped by `overflow-x: hidden\|clip\|auto\|scroll` ancestors and `position: fixed`; deduplicates descendants |
| `CLIPPED_TEXT` | `error` | Direct text overflows `overflow: hidden\|clip` by `> 3px` | Ignores `text-overflow: ellipsis`, `-webkit-line-clamp`, `sr-only` / visually-hidden elements, and deep negative `text-indent` |
| `OVERLAP` | `error` | Visible siblings collide by `> 6px` on both X and Y | Ignores `position: absolute\|fixed\|sticky`, `pointer-events: none`, SVG internals, visually-hidden nodes, and uses `getClientRects()` for inline flow |
| `BROKEN_IMAGE` | `error` | Visible `<img>` with `complete && naturalWidth === 0` | Ignores hidden or zero-size images |
| `INTERCEPTED_CLICK` | `error` | In-viewport interactive control whose center hits `null` or an unrelated element via `elementFromPoint` | Ignores offscreen/overflow-clipped centers, disabled/`pointer-events: none` targets, target descendants (icons/spans), ancestor `<label>`/`label[for]`, and `pointer-events: none` hit nodes |
| `TAP_TARGET` | `warn` | Interactive control `< 40x40px` (`viewport <= 480px` only) | Ignores inline `<a>` links inside `<p>` or `<li>`, hidden inputs, and checkboxes/radios inside `>= 40x40px` labels |
| `LOW_CONTRAST` | `warn` | Text vs effective background below WCAG AA (`4.5:1` normal, `3.0:1` large/bold) | Skips any element with a non-`none` `backgroundImage` between the text and its opaque background; skips disabled controls |
| `ASPECT_DISTORTION` | `warn` | Loaded visible `<img>` (`>= 24x24px`) with natural vs rendered ratio delta `> 20%` | Skips `object-fit: cover`, `contain`, and `scale-down`, unloaded images, and icons `< 24px` |

### Opt-in `--craft` Rules (5)

All `--craft` checks emit `warn` severity (exit code `0` unless a default error also fires) and appear in terminal, `--agent`, `--json`, and `--screenshot` output.

| Rule | Severity | Condition | False-Positive Guards |
| --- | --- | --- | --- |
| `WIDE_MEASURE` | `warn` | Visible `<p>` on desktop (`viewport >= 1024px`) with `>= 120` chars whose content width exceeds `fontSize * 0.55 * 85` (`~85ch`) | Desktop-only (`>= 1024px`); skips short paragraphs (`< 120` chars), hidden nodes, and excludes padding/borders |
| `TINY_TEXT` | `warn` | Visible multi-word `<p>`, `<li>`, `<td>`, `<dd>` with `fontSize < 12px`, or multi-line `<p>` (`contentHeight > fontSize * 1.8`) with numeric `lineHeight / fontSize < 1.25` | Skips single-word text, badges/pills/chips/tags/kickers/eyebrows, `[role="status"]`, `sup`, `sub`, `code`, `pre`, `kbd`, `samp`, and `line-height: normal` |
| `FONT_SOUP` | `warn` | `> 3` distinct normalized primary `font-family` names across visible text elements (flagged once per viewport) | Ignores hidden, SVG, form-control, and empty-text nodes; normalizes quotes and casing |
| `MISSING_FOCUS_RING` | `warn` | Interactive control (`a[href]`, `button`, `input:not([type="hidden"])`, `select`, `textarea`) that suppresses outline (`none`/`hidden`/`0px`) with no `outlineStyle`, `outlineWidth`, `boxShadow`, or `borderColor` delta on focus | Caps at 25 visible enabled controls; skips hidden/`disabled`/`pointer-events: none` nodes; restores blur, previous focus, and scroll position |
| `SLOP_COPY` | `warn` | Visible `h1`–`h6` or `p` matching a case-insensitive phrase: `lorem ipsum`, `acme corp`, `supercharge your`, `elevate your`, `unlock the power of`, `revolutionize your`, `seamless experience` | Exact multi-word phrase matching on visible headings and paragraphs only; reports matched phrase and selector |

## CLI Flags

| Flag | Default | Description |
| --- | --- | --- |
| `--agent` | `false` | Compact token-efficient lines starting with `RECTLINT_PASS` or `RECTLINT_FAIL` |
| `--json` | `false` | Structured machine-readable JSON report |
| `--screenshot` | `false` | Save annotated full-page PNGs with numbered bounding boxes |
| `--out <dir>` | `.rectlint` | Output directory for screenshots |
| `--viewports <list>` | `375,1440` | Comma-separated widths (`375,1440`) or `WxH` pairs (`375x812,1440x900`) |
| `--dark` | `false` | Scan both `light` and `dark` `colorScheme` modes |
| `--craft` | `false` | Run opt-in anti-slop DOM craft checks (5 warning-level rules) |
| `-h, --help` | — | Show usage and exit `0` |

### Exit Codes

| Code | Meaning |
| --- | --- |
| `0` | Pass (`errors === 0`; warnings may still be reported) |
| `1` | Fail (one or more layout errors found) |
| `2` | Invalid arguments, missing file, or no browser available |

### Browser Discovery

1. `RECTLINT_CHROME_PATH` environment variable (explicit binary path).
2. System Google Chrome (`channel: 'chrome'`).
3. System Microsoft Edge (`channel: 'msedge'`).
4. Default Playwright Chromium (`npx playwright-core install chromium`).

## Development

```bash
npm run typecheck
npm run build
npm test
```

## Requirements & License

Requires Node.js `>= 18` (`engines.node` in [package.json](./package.json)) and a Chromium-based browser (auto-detected).
[MIT](./LICENSE) © 2026 Niyaz N 

