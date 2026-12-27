<div align="center">

# RECTLINT

**Give your coding agent eyes—without paying for vision tokens.**

[![CI](https://img.shields.io/github/actions/workflow/status/konandesignsin/rectlint/ci.yml?branch=main&style=flat-square&label=CI&color=111111&labelColor=f4f4f5)](https://github.com/konandesignsin/rectlint/actions/workflows/ci.yml)
[![Dependencies](https://img.shields.io/badge/dependencies-1-111111?style=flat-square&labelColor=f4f4f5)](./package.json)
[![LLM Tokens](https://img.shields.io/badge/LLM_tokens-0-111111?style=flat-square&labelColor=f4f4f5)](#why-rectlint)
[![License](https://img.shields.io/badge/license-MIT-111111?style=flat-square&labelColor=f4f4f5)](./LICENSE)

<br />

<img src="./docs/preview.png" alt="rectlint catching layout bugs" width="100%" />

</div>

---

## Why rectlint

- **Zero LLM cost** — pure deterministic DOM geometry and WCAG math running locally in headless Chromium. No vision API calls, no flaky screenshot guesses, no per-turn token burn.
- **Zero browser bloat** — single runtime dependency (`playwright-core`). Auto-detects system Chrome or Edge before falling back to Playwright Chromium, reusing one browser instance across viewports.
- **Zero false-positive noise** — every rule skips intentional CSS patterns (`text-overflow: ellipsis`, `sr-only`, sticky/fixed/absolute elements, `pointer-events: none`, inline links inside `<p>`/`<li>`, and text layered over `background-image`).

## Quick Start

```bash
npm install
npm run build

# Human-readable terminal report
npx rectlint demo/broken.html

# Save annotated full-page screenshots to .rectlint/375.png and .rectlint/1440.png
npx rectlint demo/broken.html --screenshot

# Compact, token-efficient output for AI coding agents
npx rectlint demo/broken.html --agent
```

Exact `--agent` output from `demo/broken.html` (exit code `1`):

```text
RECTLINT_FAIL | 7 errors | 3 warnings | 2 scans
OVERFLOW_X | [375px] div#benchmark-strip | +105px | right=480px > viewport=375px (doc scrollWidth=480px) | FIX: Use max-width: 100%, remove fixed width/min-width, or wrap in overflow-x: auto
CLIPPED_TEXT | [375px] div#release-ticker | +106px | horizontal overflow 106px > 3px threshold (box 210x32px) | FIX: Allow wrapping, increase container size, or add text-overflow: ellipsis if intentional
OVERLAP | [375px] div#plan-sla-note | 285x18px | div#plan-price-row collides with div#plan-sla-note (285x18px > 6px) | FIX: Remove negative margin, fix grid placement, or increase spacing between siblings
BROKEN_IMAGE | [375px] img#dashboard-preview | 0x0 natural | src="./assets/missing-preview.png" naturalWidth=0 | FIX: Verify the image path/URL responds cleanly or provide a fallback
TAP_TARGET | [375px] button#copy-cmd-btn | 28x28px | size 28x28px < 40x40px | FIX: Increase width/height or padding to at least 40x40px
LOW_CONTRAST | [375px] p#billing-footnote | 2.06:1 | #b4b4bc on #ffffff (2.06:1 < 4.5:1) | FIX: Adjust text or background color to achieve >= 4.5:1 contrast
CLIPPED_TEXT | [1440px] div#release-ticker | +106px | horizontal overflow 106px > 3px threshold (box 210x32px) | FIX: Allow wrapping, increase container size, or add text-overflow: ellipsis if intentional
OVERLAP | [1440px] div#plan-sla-note | 390x18px | div#plan-price-row collides with div#plan-sla-note (390x18px > 6px) | FIX: Remove negative margin, fix grid placement, or increase spacing between siblings
BROKEN_IMAGE | [1440px] img#dashboard-preview | 0x0 natural | src="./assets/missing-preview.png" naturalWidth=0 | FIX: Verify the image path/URL responds cleanly or provide a fallback
LOW_CONTRAST | [1440px] p#billing-footnote | 2.06:1 | #b4b4bc on #ffffff (2.06:1 < 4.5:1) | FIX: Adjust text or background color to achieve >= 4.5:1 contrast
```

When `--screenshot` is enabled, annotated PNGs are saved per viewport and color scheme under `.rectlint/` (for example `.rectlint/375.png`, `.rectlint/1440.png`, and `.rectlint/375-dark.png` with `--dark`).

## Agent Skills

Install the 4-skill pack into your project with one command (zero extra dependencies):

```bash
# Install into both .agents/skills/ and .claude/skills/
npx rectlint init

# Or target a single location / overwrite modified files
npx rectlint init --claude
npx rectlint init --agents
npx rectlint init --force
```

Or install via the cross-agent skills CLI:

```bash
npx skills add konandesignsin/rectlint
```

| Skill | Trigger | What it does |
| --- | --- | --- |
| `rectlint-fix` | Auto after UI/CSS edits | Runs `--agent`, maps selectors + pixel deltas to source, fixes CSS/markup, loops up to 3 times |
| `rectlint-audit` | Manual | Read-only sweep across `375px`, `768px`, and `1440px` in light + `--dark` mode, grouped by severity |
| `rectlint-pr-gate` | Manual (`disable-model-invocation: true`) | Checks `git diff` for changed routes/views, runs rectlint, fails on regressions |
| `rectlint-triage` | Manual | Investigates suspected false positives before changing CSS so intentional UI stays intact |

Default install targets: `.agents/skills/` (Cursor, Codex, Copilot, Gemini CLI) and `.claude/skills/` (Claude Code). Existing modified files are preserved unless `--force` is passed. The legacy root [`SKILL.md`](./SKILL.md) remains available for single-file setups.

## Rules

| Rule | Severity | Condition | False-Positive Guards |
| --- | --- | --- | --- |
| `OVERFLOW_X` | `error` | `documentElement.scrollWidth > innerWidth + 1` | Ignores elements clipped by `overflow-x: hidden\|clip\|auto\|scroll` ancestors and `position: fixed`; deduplicates descendants |
| `CLIPPED_TEXT` | `error` | Direct text overflows `overflow: hidden\|clip` by `> 3px` | Ignores `text-overflow: ellipsis`, `-webkit-line-clamp`, `sr-only` / visually-hidden elements, and deep negative `text-indent` |
| `OVERLAP` | `error` | Visible siblings collide by `> 6px` on both X and Y | Ignores `position: absolute\|fixed\|sticky`, `pointer-events: none`, SVG internals, visually-hidden nodes, and uses `getClientRects()` for inline flow |
| `BROKEN_IMAGE` | `error` | Visible `<img>` with `complete && naturalWidth === 0` | Ignores hidden or zero-size images |
| `TAP_TARGET` | `warn` | Interactive control `< 40x40px` (`viewport <= 480px` only) | Ignores inline `<a>` links inside `<p>` or `<li>`, hidden inputs, and checkboxes/radios inside `>= 40x40px` labels |
| `LOW_CONTRAST` | `warn` | Text vs effective background below WCAG AA (`4.5:1` normal, `3.0:1` large/bold) | Skips any element with a non-`none` `backgroundImage` between the text and its opaque background; skips disabled controls |

## CLI Flags

| Flag | Default | Description |
| --- | --- | --- |
| `--agent` | `false` | Compact token-efficient lines starting with `RECTLINT_PASS` or `RECTLINT_FAIL` |
| `--json` | `false` | Structured machine-readable JSON report |
| `--screenshot` | `false` | Save annotated full-page PNGs with numbered bounding boxes |
| `--out <dir>` | `.rectlint` | Output directory for screenshots |
| `--viewports <list>` | `375,1440` | Comma-separated widths (`375,1440`) or `WxH` pairs (`375x812,1440x900`) |
| `--dark` | `false` | Scan both `light` and `dark` `colorScheme` modes |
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

## License

[MIT](./LICENSE) © 2026 Niyaz N 

