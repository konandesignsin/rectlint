import type { LayoutIssue, ScanResult } from './types.js';

function supportsColor(): boolean {
  if (process.env.NO_COLOR) return false;
  if (process.env.FORCE_COLOR && process.env.FORCE_COLOR !== '0') return true;
  return Boolean(process.stdout.isTTY);
}

function makeAnsi(enabled: boolean) {
  const wrap = (code: string) => (text: string) =>
    enabled ? `\x1b[${code}m${text}\x1b[0m` : text;
  return {
    bold: wrap('1'),
    dim: wrap('2'),
    red: wrap('31'),
    green: wrap('32'),
    yellow: wrap('33'),
    redBold: wrap('1;31'),
    yellowBold: wrap('1;33'),
    whiteBold: wrap('1;37'),
    greenBold: wrap('1;32'),
  };
}

function formatViewportTag(issue: LayoutIssue): string {
  return issue.colorScheme === 'dark'
    ? `[${issue.viewport}px dark]`
    : `[${issue.viewport}px]`;
}

export function formatHuman(result: ScanResult): string {
  const c = makeAnsi(supportsColor());
  const lines: string[] = [];

  const viewportSummary = result.viewports
    .map((v) => `${v.width}px${v.colorScheme === 'dark' ? ':dark' : ''}`)
    .join(', ');

  lines.push('');
  lines.push(
    `${c.bold('rectlint')}  ${c.dim(result.target)}  ${c.dim(`(${viewportSummary}, ${result.durationMs}ms)`)}`
  );
  lines.push(c.dim('─'.repeat(72)));

  if (result.issues.length === 0) {
    lines.push(`  ${c.greenBold('PASS')}  No layout issues detected.`);
  } else {
    for (let i = 0; i < result.issues.length; i += 1) {
      const issue = result.issues[i];
      const badge = issue.severity === 'error' ? c.redBold('ERR ') : c.yellowBold('WARN');
      const idx = c.dim(`#${String(i + 1).padEnd(2)}`);
      const vp = c.dim(formatViewportTag(issue));

      lines.push(`  ${idx} ${badge}  ${c.bold(issue.rule.padEnd(13))} ${vp}  ${issue.selector}`);
      lines.push(`        ${c.dim(`${issue.detail}  |  ${issue.hint}`)}`);
    }
  }

  lines.push(c.dim('─'.repeat(72)));

  const status = result.passed ? c.greenBold('PASS') : c.redBold('FAIL');
  const errLabel = result.errors === 1 ? '1 error' : `${result.errors} errors`;
  const warnLabel = result.warnings === 1 ? '1 warning' : `${result.warnings} warnings`;
  const vpCount = result.viewports.length === 1 ? '1 scan' : `${result.viewports.length} scans`;

  lines.push(
    `  ${status}  ${result.errors > 0 ? c.red(errLabel) : errLabel}  ${c.dim('·')}  ${
      result.warnings > 0 ? c.yellow(warnLabel) : warnLabel
    }  ${c.dim(`·  ${vpCount}`)}`
  );

  if (result.screenshots.length > 0) {
    lines.push('');
    lines.push(`  ${c.dim('Screenshots:')}`);
    for (const file of result.screenshots) {
      lines.push(`    ${c.dim(file)}`);
    }
  }

  lines.push('');
  return lines.join('\n');
}

export function formatAgent(result: ScanResult): string {
  const lines: string[] = [];
  const header = result.passed ? 'RECTLINT_PASS' : 'RECTLINT_FAIL';
  lines.push(
    `${header} | ${result.errors} errors | ${result.warnings} warnings | ${result.viewports.length} scans`
  );

  for (const issue of result.issues) {
    const vp = formatViewportTag(issue);
    lines.push(
      `${issue.rule} | ${vp} ${issue.selector} | ${issue.delta} | ${issue.detail} | FIX: ${issue.hint}`
    );
  }

  for (const file of result.screenshots) {
    lines.push(`SCREENSHOT | ${file}`);
  }

  return lines.join('\n');
}

export function formatJson(result: ScanResult): string {
  return JSON.stringify(result, null, 2);
}
