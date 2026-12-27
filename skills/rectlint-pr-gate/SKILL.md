---
name: rectlint-pr-gate
description: "Pre-PR layout regression gate that inspects git diff to find changed routes, pages, components, and styles, runs rectlint on affected views, and fails the check on layout errors. When to use: only when manually invoked before opening or merging a pull request to verify changed UI views pass rectlint. When NOT to use: automatically during normal editing loops (use rectlint-fix), full exploratory site audits (use rectlint-audit), or investigating suspected false positives (use rectlint-triage)."
disable-model-invocation: true
---

# rectlint-pr-gate

Run a targeted pre-PR regression check on every view affected by the current branch diff.

## Guardrail

This is a **verification gate**, not an auto-fixer. Do **NOT** modify source files during the gate run. Report pass/fail clearly and let the developer choose whether to run `rectlint-fix` or `rectlint-triage`.

## Workflow

1. **Inspect changed files against the base branch**:
   ```bash
   git diff --name-only $(git merge-base HEAD main 2>/dev/null || echo HEAD~1)...HEAD
   git status --short
   ```
   Include both committed branch changes and any uncommitted local edits. If the default branch is `master` or another base, substitute it.
2. **Identify affected routes and HTML targets**:
   - Directly edited `.html` files -> scan those paths.
   - Route/page files (e.g. `app/**/page.*`, `pages/**/*`, `routes/**/*`, `src/views/**/*`) -> map each file to its URL path.
   - Shared layouts, global CSS, theme tokens, or widely imported UI components -> scan representative routes (at minimum `/`, plus the primary affected flow/view).
   - **No UI/style/asset changes** (e.g. backend, docs, CI, tests only) -> report `GATE SKIPPED (no UI files changed)` and stop.
3. **Verify the app is reachable** — confirm the dev/preview server URL responds (for example `http://localhost:3000`). For static `.html` files, pass the file paths directly. If a server is required and not running, report `GATE BLOCKED` and state the command needed to start it.
4. **Run rectlint on each affected target**:
   ```bash
   npx rectlint <url-or-html-file> --agent
   ```
   - Add `--dark` if CSS variables, theme files, dark-mode classes, or color definitions changed.
   - Add `--viewports 375,768,1440` if media queries, grid/flex layout, or global styles changed.
5. **Evaluate the gate**:
   - Exit `0` on every scanned target -> **PASS** (list any warnings as non-blocking advisories).
   - Exit `1` on any target -> **FAIL** (block the PR check; list every error line verbatim with target and viewport).
   - Exit `2` on any target -> **ERROR / BLOCKED** (do not treat as a pass; report the missing file, unreachable URL, or missing browser error).

## Gate Summary Format

```markdown
### rectlint PR Gate: PASS | FAIL | BLOCKED | SKIPPED
- Base diff: `<branch or commit>` (`<count>` UI files changed)
- Targets scanned: `<list of URLs/files>`
- Flags used: `--agent` [+ `--dark` / `--viewports 375,768,1440`]

| Target | Exit | Errors | Warnings | Status |
| --- | --- | --- | --- | --- |
```

On **FAIL**, include the offending `RULE | [viewport] selector | delta | detail | FIX: hint` lines and suggest running `rectlint-fix` for real bugs or `rectlint-triage` for suspected false positives.
