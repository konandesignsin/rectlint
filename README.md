# rectlint

Fast, zero-LLM, deterministic visual layout bug catcher CLI for AI coding agents.

## Install

```bash
npm install
npm run build
```

Requires Chrome, Microsoft Edge, or Playwright Chromium (`npx playwright-core install chromium`). Set `RECTLINT_CHROME_PATH` to pin a specific binary.

## Usage

```bash
npx rectlint demo/broken.html
npx rectlint demo/broken.html --agent
npx rectlint demo/broken.html --screenshot --dark
npx rectlint http://localhost:3000 --viewports 375,1440 --json
```

### Flags

- `--agent` — compact lines starting with `RECTLINT_PASS` or `RECTLINT_FAIL`
- `--json` — structured JSON report
- `--screenshot` — save annotated full-page PNGs into `.rectlint/`
- `--out <dir>` — screenshot output directory (default: `.rectlint`)
- `--viewports <list>` — comma-separated widths or `WxH` pairs (default: `375,1440`)
- `--dark` — also scan with `colorScheme: 'dark'`
- `-h, --help` — show usage

### Exit Codes

- `0` — no errors (warnings allowed)
- `1` — one or more layout errors detected
- `2` — invalid arguments, missing file, or no browser found

## Rules

| Rule | Severity | Description |
| --- | --- | --- |
| `OVERFLOW_X` | error | Document overflows horizontally past the viewport edge |
| `CLIPPED_TEXT` | error | Direct text overflows an `overflow: hidden\|clip` box by > 3px (ignores `ellipsis` and `sr-only`) |
| `OVERLAP` | error | Visible siblings collide by > 6px on both axes (ignores `absolute`/`fixed`/`sticky` and `pointer-events: none`) |
| `BROKEN_IMAGE` | error | Visible `<img>` with `complete && naturalWidth === 0` |
| `TAP_TARGET` | warn | Interactive controls smaller than 40x40px on viewports <= 480px (ignores inline `<a>` in `<p>`/`<li>`) |
| `LOW_CONTRAST` | warn | Text contrast below WCAG AA (4.5:1 normal, 3.0:1 large/bold); skips layers with `background-image` |

## Agent Integration

Copy or link [`SKILL.md`](./SKILL.md) into your coding agent's skills directory so it runs `npx rectlint <url> --agent` after frontend edits and loops until `RECTLINT_PASS`.
