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
  'INTERCEPTED_CLICK',
  'TAP_TARGET',
  'LOW_CONTRAST',
  'ASPECT_DISTORTION',
] as const;

test('demo/broken.html triggers all 8 rules cleanly with exit code 1 (--json)', () => {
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
  const intercepted = result.issues.filter((issue) => issue.rule === 'INTERCEPTED_CLICK');
  assert.ok(intercepted.length > 0, 'Expected INTERCEPTED_CLICK issue');
  assert.equal(intercepted[0].severity, 'error');
  assert.ok(
    intercepted[0].detail.includes('button#claim-credit-btn') &&
      intercepted[0].detail.includes('div#hero-promo-scrim'),
    `Expected target and blocker selectors in INTERCEPTED_CLICK detail, got: ${intercepted[0].detail}`
  );

  const distorted = result.issues.filter((issue) => issue.rule === 'ASPECT_DISTORTION');
  assert.ok(distorted.length > 0, 'Expected ASPECT_DISTORTION issue');
  assert.equal(distorted[0].severity, 'warn');
  assert.ok(
    distorted[0].detail.includes('2.00:1') && distorted[0].detail.includes('1.00:1'),
    `Expected natural vs rendered ratios in ASPECT_DISTORTION detail, got: ${distorted[0].detail}`
  );
});

test('demo/broken.html --agent prints RECTLINT_FAIL and all 8 rules', () => {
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
      .btn-wrap { position: relative; display: inline-flex; margin-top: 16px; }
      .pe-none-overlay { position: absolute; inset: 0; pointer-events: none; }
      .icon-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; background: #18181b; color: #fff; border: 0; border-radius: 6px; }
      .check-label { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 8px; margin-top: 12px; }
      .img-row { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 16px; }
      .fit-cover { width: 100px; height: 100px; object-fit: cover; display: block; }
      .fit-contain { width: 100px; height: 100px; object-fit: contain; display: block; }
      .fit-scale-down { width: 100px; height: 100px; object-fit: scale-down; display: block; }
      .tiny-img { width: 20px; height: 20px; display: block; }
      .offscreen-wrap { position: relative; margin-top: 1400px; display: inline-flex; }
      .blocker { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.2); }
      .clip-box { width: 120px; overflow: hidden; margin-top: 12px; position: relative; }
      .clipped-btn { margin-left: 200px; min-width: 60px; min-height: 44px; }
      .disabled-wrap { position: relative; display: inline-flex; margin-top: 12px; }
      .disabled-btn { min-height: 44px; padding: 0 14px; }
      .wrap-para { width: 180px; }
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
      <p class="wrap-para">Here is a <a href="#wrapped">very long inline link that wraps onto multiple lines</a> safely.</p>
      <ul><li><a href="#li">list link</a></li></ul>
      <div class="grad">Text over gradient should skip contrast</div>
      <div class="scroller"><div class="wide-inner">Scrollable wide content</div></div>
      <a class="btn" href="#ok">Continue</a>
      <div class="btn-wrap">
        <button class="icon-btn" type="button">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect width="16" height="16" fill="currentColor" /></svg>
          <span>Save</span>
        </button>
        <div class="pe-none-overlay" aria-hidden="true"></div>
      </div>
      <div>
        <label class="check-label"><input type="checkbox" /> <span>Accept terms</span></label>
      </div>
      <div class="img-row">
        <img class="fit-cover" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='100'%3E%3Crect width='200' height='100' fill='%2318181b'/%3E%3C/svg%3E" alt="cover" />
        <img class="fit-contain" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='100'%3E%3Crect width='200' height='100' fill='%2318181b'/%3E%3C/svg%3E" alt="contain" />
        <img class="fit-scale-down" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='100'%3E%3Crect width='200' height='100' fill='%2318181b'/%3E%3C/svg%3E" alt="scale-down" />
        <img class="tiny-img" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='100'%3E%3Crect width='200' height='100' fill='%2318181b'/%3E%3C/svg%3E" alt="tiny" />
      </div>
      <div class="clip-box">
        <button class="clipped-btn" type="button">Clipped</button>
      </div>
      <div class="disabled-wrap">
        <button class="disabled-btn" type="button" disabled>Disabled</button>
        <div class="blocker" aria-hidden="true"></div>
      </div>
      <div class="offscreen-wrap">
        <button class="icon-btn" type="button">Offscreen CTA</button>
        <div class="blocker" aria-hidden="true"></div>
      </div>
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

test('demo/broken.html --screenshot saves annotated PNGs for all 8 rules', () => {
  withTempDir((outDir) => {
    const proc = spawnSync(
      process.execPath,
      [cliPath, demoPath, '--screenshot', '--out', outDir, '--json'],
      {
        cwd: rootDir,
        encoding: 'utf8',
        timeout: 60000,
      }
    );

    assert.equal(proc.status, 1, `Expected exit code 1, got ${proc.status}\nstderr: ${proc.stderr}`);
    const result = JSON.parse(proc.stdout) as ScanResult;
    assert.equal(result.screenshots.length, 2);
    assert.ok(fs.existsSync(path.join(outDir, '375.png')));
    assert.ok(fs.existsSync(path.join(outDir, '1440.png')));
    const rulesFound = new Set(result.issues.map((i) => i.rule));
    assert.ok(rulesFound.has('INTERCEPTED_CLICK'));
    assert.ok(rulesFound.has('ASPECT_DISTORTION'));
  });
});

test('INTERCEPTED_CLICK and ASPECT_DISTORTION respect ancestor label and ratio boundary guards', () => {
  withTempDir((tmpDir) => {
    const htmlPath = path.join(tmpDir, 'edge-guards.html');
    fs.writeFileSync(
      htmlPath,
      `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Edge guards</title>
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; font-family: sans-serif; background: #fff; color: #18181b; padding: 16px; }
      .exact-20 { width: 120px; height: 100px; display: block; }
      .over-20 { width: 125px; height: 100px; display: block; margin-top: 12px; }
      .label-cover { position: relative; display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; margin-top: 12px; }
      .label-cover::after { content: ''; position: absolute; inset: 0; }
      .control { min-height: 44px; padding: 0 12px; }
    </style>
  </head>
  <body>
    <img class="exact-20" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect width='100' height='100' fill='%2318181b'/%3E%3C/svg%3E" alt="20 percent exact" />
    <img class="over-20" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect width='100' height='100' fill='%2318181b'/%3E%3C/svg%3E" alt="25 percent distorted" />
    <label class="label-cover">
      <button class="control" type="button">Inside label</button>
    </label>
  </body>
</html>`,
      'utf8'
    );

    const proc = spawnSync(process.execPath, [cliPath, htmlPath, '--json'], {
      cwd: rootDir,
      encoding: 'utf8',
      timeout: 60000,
    });
    assert.equal(proc.status, 0, `Expected exit 0 (only ASPECT_DISTORTION warn), got ${proc.status}\nstdout: ${proc.stdout}\nstderr: ${proc.stderr}`);
    const result = JSON.parse(proc.stdout) as ScanResult;
    const intercepted = result.issues.filter((i) => i.rule === 'INTERCEPTED_CLICK');
    assert.equal(intercepted.length, 0, `Expected ancestor <label> to suppress INTERCEPTED_CLICK, got: ${JSON.stringify(intercepted)}`);
    const distortedSelectors = new Set(
      result.issues.filter((i) => i.rule === 'ASPECT_DISTORTION').map((i) => i.selector)
    );
    assert.equal(distortedSelectors.size, 1, `Expected only .over-20 to trigger ASPECT_DISTORTION, got: ${Array.from(distortedSelectors).join(', ')}`);
    assert.ok(Array.from(distortedSelectors)[0].includes('over-20'));
  });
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
  'rectlint-craft',
  'rectlint-design',
  'rectlint-fix',
  'rectlint-pr-gate',
  'rectlint-triage',
] as const;

const LINT_SKILLS = [
  'rectlint-audit',
  'rectlint-fix',
  'rectlint-pr-gate',
  'rectlint-triage',
] as const;

const DESIGN_SKILLS = ['rectlint-craft', 'rectlint-design'] as const;

function withTempDir(fn: (dir: string) => void): void {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rectlint-init-'));
  try {
    fn(tmpDir);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

test('rectlint init installs all 6 skills to .agents/skills and .claude/skills by default', () => {
  withTempDir((tmpDir) => {
    const proc = spawnSync(process.execPath, [cliPath, 'init'], {
      cwd: tmpDir,
      encoding: 'utf8',
    });

    assert.equal(proc.status, 0, `Expected exit code 0, got ${proc.status}\nstderr: ${proc.stderr}`);
    assert.ok(proc.stdout.includes('12 installed'), `Unexpected summary:\n${proc.stdout}`);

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

test('rectlint init respects --claude, --agents, --lint-only, and --design-only filters', () => {
  withTempDir((tmpDir) => {
    const claudeProc = spawnSync(process.execPath, [cliPath, 'init', '--claude'], {
      cwd: tmpDir,
      encoding: 'utf8',
    });
    assert.equal(claudeProc.status, 0, `stderr: ${claudeProc.stderr}`);
    assert.ok(claudeProc.stdout.includes('6 installed'), `Unexpected summary:\n${claudeProc.stdout}`);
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
    assert.ok(agentsProc.stdout.includes('6 installed'), `Unexpected summary:\n${agentsProc.stdout}`);
    assert.equal(fs.existsSync(path.join(tmpDir, '.claude')), false);
    for (const skill of EXPECTED_SKILLS) {
      assert.ok(fs.existsSync(path.join(tmpDir, '.agents/skills', skill, 'SKILL.md')));
    }
  });

  withTempDir((tmpDir) => {
    const lintOnlyProc = spawnSync(process.execPath, [cliPath, 'init', '--lint-only'], {
      cwd: tmpDir,
      encoding: 'utf8',
    });
    assert.equal(lintOnlyProc.status, 0, `stderr: ${lintOnlyProc.stderr}`);
    assert.ok(lintOnlyProc.stdout.includes('8 installed'), `Unexpected summary:\n${lintOnlyProc.stdout}`);
    for (const base of ['.agents/skills', '.claude/skills']) {
      for (const skill of LINT_SKILLS) {
        assert.ok(fs.existsSync(path.join(tmpDir, base, skill, 'SKILL.md')));
      }
      for (const skill of DESIGN_SKILLS) {
        assert.equal(fs.existsSync(path.join(tmpDir, base, skill)), false);
      }
    }
  });

  withTempDir((tmpDir) => {
    const designOnlyProc = spawnSync(process.execPath, [cliPath, 'init', '--design-only'], {
      cwd: tmpDir,
      encoding: 'utf8',
    });
    assert.equal(designOnlyProc.status, 0, `stderr: ${designOnlyProc.stderr}`);
    assert.ok(designOnlyProc.stdout.includes('4 installed'), `Unexpected summary:\n${designOnlyProc.stdout}`);
    for (const base of ['.agents/skills', '.claude/skills']) {
      for (const skill of DESIGN_SKILLS) {
        assert.ok(fs.existsSync(path.join(tmpDir, base, skill, 'SKILL.md')));
      }
      for (const skill of LINT_SKILLS) {
        assert.equal(fs.existsSync(path.join(tmpDir, base, skill)), false);
      }
    }
  });

  withTempDir((tmpDir) => {
    const comboProc = spawnSync(process.execPath, [cliPath, 'init', '--claude', '--design-only'], {
      cwd: tmpDir,
      encoding: 'utf8',
    });
    assert.equal(comboProc.status, 0, `stderr: ${comboProc.stderr}`);
    assert.ok(comboProc.stdout.includes('2 installed'), `Unexpected summary:\n${comboProc.stdout}`);
    assert.equal(fs.existsSync(path.join(tmpDir, '.agents')), false);
    for (const skill of DESIGN_SKILLS) {
      assert.ok(fs.existsSync(path.join(tmpDir, '.claude/skills', skill, 'SKILL.md')));
    }
    for (const skill of LINT_SKILLS) {
      assert.equal(fs.existsSync(path.join(tmpDir, '.claude/skills', skill)), false);
    }
  });

  withTempDir((tmpDir) => {
    const unionProc = spawnSync(
      process.execPath,
      [cliPath, 'init', '--agents', '--lint-only', '--design-only'],
      {
        cwd: tmpDir,
        encoding: 'utf8',
      }
    );
    assert.equal(unionProc.status, 0, `stderr: ${unionProc.stderr}`);
    assert.ok(unionProc.stdout.includes('6 installed'), `Unexpected summary:\n${unionProc.stdout}`);
    assert.equal(fs.existsSync(path.join(tmpDir, '.claude')), false);
    for (const skill of EXPECTED_SKILLS) {
      assert.ok(fs.existsSync(path.join(tmpDir, '.agents/skills', skill, 'SKILL.md')));
    }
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
    assert.ok(unchanged.stdout.includes('12 unchanged'), `Unexpected summary:\n${unchanged.stdout}`);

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
    assert.ok(safeRun.stdout.includes('11 unchanged'), `Expected 11 unchanged:\n${safeRun.stdout}`);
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
    assert.ok(forceRun.stdout.includes('5 unchanged'), `Expected 5 unchanged:\n${forceRun.stdout}`);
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
  assert.ok(helpProc.stdout.includes('--lint-only'));
  assert.ok(helpProc.stdout.includes('--design-only'));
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
