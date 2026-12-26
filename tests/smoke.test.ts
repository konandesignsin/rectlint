import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { ScanResult } from '../src/types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cliPath = path.join(rootDir, 'dist', 'cli.js');
const demoPath = path.join(rootDir, 'demo', 'broken.html');

const EXPECTED_RULES = [
  'OVERFLOW_X',
  'CLIPPED_TEXT',
  'OVERLAP',
  'BROKEN_IMAGE',
  'TAP_TARGET',
  'LOW_CONTRAST',
] as const;

test('demo/broken.html triggers all 6 rules cleanly with exit code 1 (--json)', () => {
  const proc = spawnSync(process.execPath, [cliPath, demoPath, '--json'], {
    cwd: rootDir,
    encoding: 'utf8',
    timeout: 60000,
  });

  assert.equal(proc.status, 1, `Expected exit code 1, got ${proc.status}\nstderr: ${proc.stderr}`);

  const result = JSON.parse(proc.stdout) as ScanResult;
  assert.equal(result.passed, false);
  assert.ok(result.errors > 0, 'Expected at least 1 error');
  assert.ok(result.warnings > 0, 'Expected at least 1 warning');

  const rulesFound = new Set(result.issues.map((issue) => issue.rule));
  for (const rule of EXPECTED_RULES) {
    assert.ok(
      rulesFound.has(rule),
      `Expected rule ${rule} to fire. Found: ${Array.from(rulesFound).join(', ')}\nIssues: ${JSON.stringify(result.issues, null, 2)}`
    );
  }

  // Ensure each rule fires on exactly one distinct selector (zero unintended extra bugs).
  for (const rule of EXPECTED_RULES) {
    const selectors = new Set(
      result.issues.filter((issue) => issue.rule === rule).map((issue) => issue.selector)
    );
    assert.equal(
      selectors.size,
      1,
      `Expected exactly 1 offending selector for ${rule}, got ${selectors.size}: ${Array.from(selectors).join(', ')}`
    );
  }
});

test('demo/broken.html --agent prints RECTLINT_FAIL and all 6 rules', () => {
  const proc = spawnSync(process.execPath, [cliPath, demoPath, '--agent'], {
    cwd: rootDir,
    encoding: 'utf8',
    timeout: 60000,
  });

  assert.equal(proc.status, 1, `Expected exit code 1, got ${proc.status}\nstderr: ${proc.stderr}`);
  const lines = proc.stdout.trim().split(/\r?\n/);
  assert.ok(lines[0].startsWith('RECTLINT_FAIL'), `Expected RECTLINT_FAIL header, got: ${lines[0]}`);
  for (const rule of EXPECTED_RULES) {
    assert.ok(proc.stdout.includes(`${rule} |`), `Expected ${rule} line in --agent output:\n${proc.stdout}`);
  }
});

test('clean page with false-positive guard patterns returns RECTLINT_PASS and exit code 0', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rectlint-clean-'));
  const cleanHtml = path.join(tmpDir, 'clean.html');
  fs.writeFileSync(
    cleanHtml,
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Clean</title>
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; font-family: sans-serif; background: #fff; color: #18181b; }
      header { position: sticky; top: 0; height: 56px; background: #fff; border-bottom: 1px solid #e4e4e7; padding: 8px 16px; }
      .wrap { position: relative; padding: 24px 16px; }
      .badge { position: absolute; top: 8px; right: 8px; background: #18181b; color: #fff; padding: 2px 6px; font-size: 11px; }
      .overlay { position: absolute; inset: 0; pointer-events: none; }
      .ellipsis { width: 160px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); }
      .grad { margin-top: 16px; padding: 16px; background-image: linear-gradient(90deg, #111, #444); color: #aaa; }
      .btn { display: inline-flex; align-items: center; justify-content: center; min-width: 44px; min-height: 44px; padding: 0 16px; background: #18181b; color: #fff; text-decoration: none; margin-top: 16px; }
      .scroller { width: 100%; overflow-x: auto; }
      .wide-inner { width: 600px; height: 24px; background: #f4f4f5; }
    </style>
  </head>
  <body>
    <header><strong>Clean</strong></header>
    <main class="wrap">
      <div class="overlay"></div>
      <span class="badge">NEW</span>
      <span class="sr-only">Screen reader text that would otherwise overflow 1px box</span>
      <div class="ellipsis">This long single-line label truncates cleanly with ellipsis</div>
      <p>Read our <a href="#ok">inline link</a> for details.</p>
      <ul><li><a href="#li">list link</a></li></ul>
      <div class="grad">Text over gradient should skip contrast</div>
      <div class="scroller"><div class="wide-inner">Scrollable wide content</div></div>
      <a class="btn" href="#ok">Continue</a>
    </main>
  </body>
</html>`,
    'utf8'
  );

  try {
    const proc = spawnSync(process.execPath, [cliPath, cleanHtml, '--agent'], {
      cwd: rootDir,
      encoding: 'utf8',
      timeout: 60000,
    });
    assert.equal(proc.status, 0, `Expected exit code 0, got ${proc.status}\nstdout: ${proc.stdout}\nstderr: ${proc.stderr}`);
    assert.ok(proc.stdout.startsWith('RECTLINT_PASS | 0 errors | 0 warnings'), `Unexpected output:\n${proc.stdout}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('--help exits with code 0', () => {
  const proc = spawnSync(process.execPath, [cliPath, '--help'], {
    cwd: rootDir,
    encoding: 'utf8',
  });
  assert.equal(proc.status, 0);
  assert.ok(proc.stdout.includes('rectlint'));
  assert.ok(proc.stdout.includes('--agent'));
});
