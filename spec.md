# rectlint — v1 Specification

Build `rectlint`, a fast, zero-LLM, deterministic visual layout bug catcher CLI for AI coding agents.

## Strict Tech Constraints
- Language: TypeScript (strict mode), bundled to ESM via `tsup` (`dist/cli.js` with `#!/usr/bin/env node` shebang).
- Runtime dependencies: ONLY `playwright-core`. Do NOT install chalk, commander, yargs, ora, or any other runtime package.
- Use Node built-ins (`node:util` `parseArgs`, `node:fs`, `node:path`, `node:url`) and raw ANSI escape codes.
- Dev dependencies: `typescript`, `tsup`, `@types/node` only.
- `package.json`: `"name": "rectlint"`, `"type": "module"`, `"bin": { "rectlint": "./dist/cli.js" }`, `"files": ["dist", "SKILL.md", "README.md"]`.

## Architecture (`src/`)
- `src/types.ts` — Shared types (`LayoutIssue`, `RuleId`, `ScanOptions`, `ScanResult`).
- `src/browser.ts` — Smart browser launcher using `playwright-core`:
  1. If `process.env.RECTLINT_CHROME_PATH` is set, use `executablePath`.
  2. Otherwise try `channel: 'chrome'`, then `channel: 'msedge'`, then default Playwright Chromium.
  3. If none exist, exit cleanly with code `2` and print a 1-line fix: `Install Chrome/Edge or run: npx playwright-core install chromium`.
  4. Reuse one browser instance across viewports and close each `BrowserContext` immediately after scanning to keep RAM low.
- `src/checks.ts` — Browser-side DOM geometry engine (`runLayoutChecks`) and screenshot overlay injector (`annotateIssues`).
- `src/format.ts` — Three output formatters:
  1. Default human output: clean, monochrome-first terminal UI (red `ERR`, yellow `WARN`, dim metadata, zero emoji bloat).
  2. `--agent` mode: ultra-compact, token-efficient lines (`OVERFLOW_X | [375px] selector | detail | FIX: ...`) starting with `RECTLINT_PASS` or `RECTLINT_FAIL`.
  3. `--json` mode: clean JSON report.
- `src/cli.ts` — CLI entrypoint supporting:
  - Target: HTTP/HTTPS URL OR local `.html` file path (auto-converted via `pathToFileURL`).
  - `--agent` (compact output for Claude Code / Cursor / Codex / Antigravity)
  - `--json` (machine-readable output)
  - `--screenshot` (draws numbered bounding boxes + rule tags onto the page and saves full-page PNGs into `.rectlint/`)
  - `--out <dir>` (default `.rectlint`)
  - `--viewports <list>` (default `375,1440`)
  - `--dark` (also scans with `colorScheme: 'dark'` to catch dark-mode contrast bugs)
  - Exit code `1` if `errors > 0`, `0` otherwise.

## Deterministic Rules (Zero False Positives Priority)
Implement these 6 rules inside `runLayoutChecks`:
1. `OVERFLOW_X` (error): `documentElement.scrollWidth > innerWidth + 1`; report top offending elements extending past the right edge.
2. `CLIPPED_TEXT` (error): direct text nodes overflowing `overflow: hidden|clip` containers by > 3px. MUST ignore intentional `text-overflow: ellipsis`, `sr-only`, and visually-hidden elements.
3. `OVERLAP` (error): visible sibling elements colliding by > 6px on both axes. MUST ignore elements with `position: absolute|fixed|sticky` or `pointer-events: none` so intentional badges, overlays, and sticky navbars never trigger false positives.
4. `BROKEN_IMAGE` (error): visible `<img>` where `complete && naturalWidth === 0`.
5. `TAP_TARGET` (warn, viewport <= 480px only): interactive elements (`button, a, input, select, textarea, [role="button"]`) smaller than 40x40px. MUST ignore inline `<a>` links inside `<p>` or `<li>`.
6. `LOW_CONTRAST` (warn): computed text color vs effective painted background below WCAG AA (4.5:1 normal, 3.0:1 large/bold). Walk up ancestors for effective background; SKIP the element if any ancestor between it and the background has a non-`none` `backgroundImage` (avoids false positives on gradients/hero images).

## Repo Extras
- `demo/broken.html`: A sleek, modern monochrome SaaS-style landing page with 6 realistic, subtle AI-generated UI bugs (one for each rule) so anyone can test immediately.
- `SKILL.md`: Ready-to-use Agent Skill instructing coding agents to run `npx rectlint <url> --agent` after UI edits and loop until `RECTLINT_PASS`.
- `tests/smoke.test.ts`: `node:test` suite running the built CLI against `demo/broken.html` and asserting all 6 rules fire with exit code `1`.

## Verification Steps
After running `npm run build`, execute and verify:
1. `node dist/cli.js demo/broken.html --screenshot`
2. `node dist/cli.js demo/broken.html --agent`
3. `npm test`
Fix any TypeScript errors, browser launch issues, or false positives until all 3 pass cleanly.