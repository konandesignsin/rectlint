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

const EXPECTED_SKILLS = [
  'rectlint-audit',
  'rectlint-fix',
  'rectlint-pr-gate',
  'rectlint-triage',
] as const;

function withTempDir(fn: (dir: string) => void): void {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rectlint-init-'));
  try {
    fn(tmpDir);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

test('rectlint init installs all 4 skills to .agents/skills and .claude/skills by default', () => {
  withTempDir((tmpDir) => {
    const proc = spawnSync(process.execPath, [cliPath, 'init'], {
      cwd: tmpDir,
      encoding: 'utf8',
    });

    assert.equal(proc.status, 0, `Expected exit code 0, got ${proc.status}\nstderr: ${proc.stderr}`);
    assert.ok(proc.stdout.includes('8 installed'), `Unexpected summary:\n${proc.stdout}`);

    for (const base of ['.agents/skills', '.claude/skills']) {
      for (const skill of EXPECTED_SKILLS) {
        const installedPath = path.join(tmpDir, base, skill, 'SKILL.md');
        const sourcePath = path.join(rootDir, 'skills', skill, 'SKILL.md');
        assert.ok(fs.existsSync(installedPath), `Missing ${installedPath}`);
        assert.ok(proc.stdout.includes(`${base}/${skill}/SKILL.md`), `Missing path in output: ${base}/${skill}/SKILL.md`);

        const content = fs.readFileSync(installedPath, 'utf8');
        const expected = fs.readFileSync(sourcePath, 'utf8');
        assert.equal(content, expected, `Content mismatch for ${installedPath}`);

        const lineCount = content.split(/\r?\n/).length;
        assert.ok(lineCount < 150, `${skill}/SKILL.md has ${lineCount} lines (must be < 150)`);

        const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
        assert.ok(fmMatch, `${skill}/SKILL.md missing YAML frontmatter`);
        const fm = fmMatch[1];
        assert.ok(fm.includes(`name: ${skill}`), `${skill}/SKILL.md frontmatter name mismatch`);

        const descMatch = fm.match(/^description:\s*"(.+)"$/m);
        assert.ok(descMatch, `${skill}/SKILL.md missing quoted description`);
        assert.ok(descMatch[1].length < 1024, `${skill} description exceeds 1024 chars`);
        assert.ok(descMatch[1].includes('When to use'), `${skill} description missing "When to use"`);
        assert.ok(descMatch[1].includes('When NOT to use'), `${skill} description missing "When NOT to use"`);

        if (skill === 'rectlint-pr-gate') {
          assert.ok(
            fm.includes('disable-model-invocation: true'),
            'rectlint-pr-gate must set disable-model-invocation: true'
          );
        }
      }
    }
  });
});

test('rectlint init respects --claude and --agents flag filtering', () => {
  withTempDir((tmpDir) => {
    const claudeProc = spawnSync(process.execPath, [cliPath, 'init', '--claude'], {
      cwd: tmpDir,
      encoding: 'utf8',
    });
    assert.equal(claudeProc.status, 0, `stderr: ${claudeProc.stderr}`);
    assert.ok(claudeProc.stdout.includes('4 installed'), `Unexpected summary:\n${claudeProc.stdout}`);
    assert.equal(fs.existsSync(path.join(tmpDir, '.agents')), false);
    for (const skill of EXPECTED_SKILLS) {
      assert.ok(fs.existsSync(path.join(tmpDir, '.claude/skills', skill, 'SKILL.md')));
    }
  });

  withTempDir((tmpDir) => {
    const agentsProc = spawnSync(process.execPath, [cliPath, 'init', '--agents'], {
      cwd: tmpDir,
      encoding: 'utf8',
    });
    assert.equal(agentsProc.status, 0, `stderr: ${agentsProc.stderr}`);
    assert.ok(agentsProc.stdout.includes('4 installed'), `Unexpected summary:\n${agentsProc.stdout}`);
    assert.equal(fs.existsSync(path.join(tmpDir, '.claude')), false);
    for (const skill of EXPECTED_SKILLS) {
      assert.ok(fs.existsSync(path.join(tmpDir, '.agents/skills', skill, 'SKILL.md')));
    }
  });

  withTempDir((tmpDir) => {
    const bothProc = spawnSync(process.execPath, [cliPath, 'init', '--claude', '--agents'], {
      cwd: tmpDir,
      encoding: 'utf8',
    });
    assert.equal(bothProc.status, 0, `stderr: ${bothProc.stderr}`);
    assert.ok(bothProc.stdout.includes('8 installed'), `Unexpected summary:\n${bothProc.stdout}`);
    assert.ok(fs.existsSync(path.join(tmpDir, '.agents/skills/rectlint-fix/SKILL.md')));
    assert.ok(fs.existsSync(path.join(tmpDir, '.claude/skills/rectlint-fix/SKILL.md')));
  });
});

test('rectlint init preserves modified files unless --force is passed', () => {
  withTempDir((tmpDir) => {
    const first = spawnSync(process.execPath, [cliPath, 'init'], {
      cwd: tmpDir,
      encoding: 'utf8',
    });
    assert.equal(first.status, 0, `stderr: ${first.stderr}`);

    // Re-running on untouched files reports unchanged.
    const unchanged = spawnSync(process.execPath, [cliPath, 'init'], {
      cwd: tmpDir,
      encoding: 'utf8',
    });
    assert.equal(unchanged.status, 0, `stderr: ${unchanged.stderr}`);
    assert.ok(unchanged.stdout.includes('8 unchanged'), `Unexpected summary:\n${unchanged.stdout}`);

    // Modify one installed file.
    const targetFile = path.join(tmpDir, '.claude/skills/rectlint-fix/SKILL.md');
    const sentinel = '# custom user modification\n';
    fs.writeFileSync(targetFile, sentinel, 'utf8');

    // Without --force, modified file must be preserved.
    const safeRun = spawnSync(process.execPath, [cliPath, 'init'], {
      cwd: tmpDir,
      encoding: 'utf8',
    });
    assert.equal(safeRun.status, 0, `stderr: ${safeRun.stderr}`);
    assert.equal(fs.readFileSync(targetFile, 'utf8'), sentinel);
    assert.ok(safeRun.stdout.includes('skipped'), `Expected skipped notice:\n${safeRun.stdout}`);
    assert.ok(safeRun.stdout.includes('1 skipped'), `Expected 1 skipped:\n${safeRun.stdout}`);
    assert.ok(safeRun.stdout.includes('7 unchanged'), `Expected 7 unchanged:\n${safeRun.stdout}`);
    assert.ok(safeRun.stdout.includes('--force'), `Expected --force hint:\n${safeRun.stdout}`);

    // With --force, modified file is overwritten with the bundled skill.
    const forceRun = spawnSync(process.execPath, [cliPath, 'init', '--claude', '--force'], {
      cwd: tmpDir,
      encoding: 'utf8',
    });
    assert.equal(forceRun.status, 0, `stderr: ${forceRun.stderr}`);
    const sourceContent = fs.readFileSync(path.join(rootDir, 'skills/rectlint-fix/SKILL.md'), 'utf8');
    assert.equal(fs.readFileSync(targetFile, 'utf8'), sourceContent);
    assert.ok(forceRun.stdout.includes('1 overwritten'), `Expected 1 overwritten:\n${forceRun.stdout}`);
    assert.ok(forceRun.stdout.includes('3 unchanged'), `Expected 3 unchanged:\n${forceRun.stdout}`);
  });
});

test('rectlint init --help exits 0 and invalid args exit 2', () => {
  const helpProc = spawnSync(process.execPath, [cliPath, 'init', '--help'], {
    cwd: rootDir,
    encoding: 'utf8',
  });
  assert.equal(helpProc.status, 0);
  assert.ok(helpProc.stdout.includes('rectlint init'));
  assert.ok(helpProc.stdout.includes('--claude'));
  assert.ok(helpProc.stdout.includes('--agents'));
  assert.ok(helpProc.stdout.includes('--force'));

  const badFlag = spawnSync(process.execPath, [cliPath, 'init', '--bogus'], {
    cwd: rootDir,
    encoding: 'utf8',
  });
  assert.equal(badFlag.status, 2);

  const extraArg = spawnSync(process.execPath, [cliPath, 'init', 'extra'], {
    cwd: rootDir,
    encoding: 'utf8',
  });
  assert.equal(extraArg.status, 2);
});
