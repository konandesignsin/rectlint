---
name: rectlint-audit
description: "Run a read-only audit across mobile (375px), tablet (768px), and desktop (1440px) in light and dark modes, grouping deterministic layout bugs and visual craft issues by severity before touching code. When to use: when the user explicitly asks for a layout audit, responsive sweep, craft/contrast/tap-target review, or dark-mode check before deciding on fixes. When NOT to use: automatically after edits when fixes are expected (use rectlint-fix), designing new UI from scratch (use rectlint-design), applying polish edits directly (use rectlint-craft), pre-PR git diff gating (use rectlint-pr-gate), or root-causing a suspected false positive (use rectlint-triage)."
---

# rectlint-audit

Perform a comprehensive, non-destructive layout sweep across breakpoints and color schemes, then wait for user approval before touching any source code.

## Guardrail

**Do NOT edit source files during an audit.** Only inspect, measure, group, and recommend.

## Workflow

1. **Confirm target(s)** — resolve the local `.html` file path(s) or running dev server URL(s). If multiple routes were requested, scan each one in sequence.
2. **Run the full sweep** (3 breakpoints × 2 color schemes = 6 scans per target, with opt-in `--craft` warnings):
   ```bash
   npx rectlint <url-or-html-file> --viewports 375,768,1440 --dark --craft --agent
   ```
   Use `--json` instead of `--agent` when aggregating many routes or counting unique selectors across viewports. Add `--screenshot` only if the user asked for annotated PNGs in `.rectlint/`.
3. **Handle exit code `2`** — report invalid target, unreachable server, or missing browser error verbatim and stop. (Exit codes `0` and `1` both produce valid audit reports.)
4. **Deduplicate and group findings by severity**:
   - **Errors** (fail build, exit `1`): `OVERFLOW_X`, `CLIPPED_TEXT`, `OVERLAP`, `BROKEN_IMAGE`, `INTERCEPTED_CLICK`.
   - **Warnings** (advisory, exit `0`): `TAP_TARGET` (`<= 480px` only), `LOW_CONTRAST` (WCAG AA), `ASPECT_DISTORTION` (`> 20%` ratio delta), plus `--craft` rules (`WIDE_MEASURE`, `TINY_TEXT`, `FONT_SOUP`, `MISSING_FOCUS_RING`, `SLOP_COPY`).
   - Collapse identical `rule + selector` findings that appear in multiple viewports into one row listing affected tags (e.g. `[375px, 768px, 375px dark]`).
   - Flag dark-mode-only regressions explicitly (issues appearing only in `dark` scans).
5. **Note craft issues (read-only)** — briefly scan the audited markup/CSS for high-signal craft concerns (arbitrary spacing off the `4px`/`8px` grid, body measure outside `45–75ch`, missing `:focus-visible` rings, harsh `#000`/`#fff` dark mode, excessive borders/shadows/badges, or cliché copy) without editing files.
6. **Note likely false positives without dismissing them** — if a finding matches an intentional pattern (carousel, sticky navbar, decorative badge/overlap, gradient/image text, visually hidden label), tag it `needs triage` and mention `rectlint-triage`.

## Report Format

Output a concise markdown report:

```markdown
### rectlint Audit — `<target>`
- Scans: `375px, 768px, 1440px` × `light, dark` (6 scans)
- Summary: `<N>` errors, `<M>` warnings (exit code `<0|1>`)

#### Errors
| Rule | Selector | Viewports | Worst Delta | Detail |
| --- | --- | --- | --- | --- |

#### Warnings
| Rule | Selector | Viewports | Worst Delta | Detail |
| --- | --- | --- | --- | --- |

#### Craft Notes
- Concise bullets (spacing rhythm, `45–75ch` measure, dark-mode surface hierarchy, `:focus-visible`, redundant borders/badges) or `None spotted`.

#### Suggested Priority
1. Highest-impact errors (e.g. mobile `OVERFLOW_X`, `INTERCEPTED_CLICK`, `BROKEN_IMAGE`, `OVERLAP`).
2. Remaining errors, then warnings (`LOW_CONTRAST` in dark mode, `TAP_TARGET`, `ASPECT_DISTORTION`).
3. Craft polish items (suggest `rectlint-craft`) and items flagged `needs triage` (`rectlint-triage`).
```

If there are zero findings, report a clean pass (`0 errors, 0 warnings across 6 scans`).

## Next Step

End by asking whether the user wants to proceed with fixing all issues, errors only, or triaging specific warnings first. Do not make edits until approved.
