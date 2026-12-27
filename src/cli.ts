import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { launchBrowser, NoBrowserError, NO_BROWSER_MESSAGE } from './browser.js';
import { annotateIssues, runLayoutChecks } from './checks.js';
import { formatAgent, formatHuman, formatJson } from './format.js';
import { formatInitResult, INIT_USAGE, installSkills } from './init.js';
import type {
  ColorScheme,
  LayoutIssue,
  ScanResult,
  ViewportConfig,
  ViewportScanSummary,
} from './types.js';

const USAGE = `rectlint - deterministic visual layout bug catcher

Usage:
  rectlint <url-or-file> [options]
  rectlint init [--claude] [--agents] [--lint-only] [--design-only] [--force]

Options:
  --agent              Compact token-efficient output for AI coding agents
  --json               Output machine-readable JSON report
  --screenshot         Save annotated full-page PNG screenshots
  --out <dir>          Output directory for screenshots (default: .rectlint)
  --viewports <list>   Comma-separated widths or WxH pairs (default: 375,1440)
  --dark               Also scan with colorScheme: 'dark'
  --craft              Run opt-in anti-slop DOM craft checks (warnings)
  -h, --help           Show this help message

Exit codes:
  0  No errors (warnings allowed)
  1  One or more layout errors found
  2  Invalid usage, missing file, or browser not found
`;

interface ParsedViewport {
  width: number;
  height: number;
}

function defaultHeightForWidth(width: number): number {
  if (width <= 480) return 812;
  if (width <= 1024) return 768;
  return 900;
}

function parseViewports(raw: string): ParsedViewport[] {
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    throw new Error(`Invalid --viewports value: "${raw}"`);
  }

  return parts.map((part) => {
    const match = part.match(/^(\d+)(?:x(\d+))?$/i);
    if (!match) {
      throw new Error(`Invalid viewport "${part}". Use width (e.g. 375) or WxH (e.g. 375x812).`);
    }
    const width = Number.parseInt(match[1], 10);
    const height = match[2] ? Number.parseInt(match[2], 10) : defaultHeightForWidth(width);
    if (width < 100 || width > 7680 || height < 100 || height > 7680) {
      throw new Error(`Viewport "${part}" out of valid range (100-7680px).`);
    }
    return { width, height };
  });
}

function resolveTarget(target: string): string {
  if (/^https?:\/\//i.test(target) || /^file:\/\//i.test(target)) {
    return target;
  }

  const resolved = path.resolve(process.cwd(), target);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Target file not found: ${resolved}`);
  }
  return pathToFileURL(resolved).href;
}

async function waitForPageReady(page: import('playwright-core').Page): Promise<void> {
  await page.evaluate(async () => {
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => setTimeout(resolve, 2500)),
      ]);
    }
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  });
}

function runInit(): never {
  let parsed;
  try {
    parsed = parseArgs({
      args: process.argv.slice(3),
      allowPositionals: true,
      strict: true,
      options: {
        claude: { type: 'boolean', default: false },
        agents: { type: 'boolean', default: false },
        'lint-only': { type: 'boolean', default: false },
        'design-only': { type: 'boolean', default: false },
        force: { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });
  } catch (err) {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n\n${INIT_USAGE}`);
    process.exit(2);
  }

  if (parsed.values.help) {
    process.stdout.write(INIT_USAGE);
    process.exit(0);
  }

  if (parsed.positionals.length > 0) {
    process.stderr.write(
      `Unexpected argument(s): ${parsed.positionals.join(' ')}\n\n${INIT_USAGE}`
    );
    process.exit(2);
  }

  try {
    const result = installSkills({
      claude: parsed.values.claude,
      agents: parsed.values.agents,
      lintOnly: parsed.values['lint-only'],
      designOnly: parsed.values['design-only'],
      force: parsed.values.force,
    });
    process.stdout.write(formatInitResult(result));
    process.exit(0);
  } catch (err) {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(2);
  }
}

async function main(): Promise<void> {
  if (process.argv[2] === 'init') {
    runInit();
  }

  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      strict: true,
      options: {
        agent: { type: 'boolean', default: false },
        json: { type: 'boolean', default: false },
        screenshot: { type: 'boolean', default: false },
        out: { type: 'string', default: '.rectlint' },
        viewports: { type: 'string', default: '375,1440' },
        dark: { type: 'boolean', default: false },
        craft: { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });
  } catch (err) {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n\n${USAGE}`);
    process.exit(2);
  }

  if (parsed.values.help) {
    process.stdout.write(USAGE);
    process.exit(0);
  }

  const target = parsed.positionals[0];
  if (!target) {
    process.stderr.write(`Missing target URL or HTML file path.\n\n${USAGE}`);
    process.exit(2);
  }

  let url: string;
  let parsedViewports: ParsedViewport[];
  try {
    url = resolveTarget(target);
    parsedViewports = parseViewports(parsed.values.viewports);
  } catch (err) {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(2);
  }

  const colorSchemes: ColorScheme[] = parsed.values.dark ? ['light', 'dark'] : ['light'];
  const configs: ViewportConfig[] = [];
  for (const vp of parsedViewports) {
    for (const colorScheme of colorSchemes) {
      configs.push({ width: vp.width, height: vp.height, colorScheme });
    }
  }

  const outDir = path.resolve(process.cwd(), parsed.values.out);
  if (parsed.values.screenshot) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const startTime = Date.now();
  let browser;
  try {
    browser = await launchBrowser();
  } catch (err) {
    if (err instanceof NoBrowserError) {
      process.stderr.write(`${NO_BROWSER_MESSAGE}\n`);
      process.exit(2);
    }
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(2);
  }

  const allIssues: LayoutIssue[] = [];
  const viewportSummaries: ViewportScanSummary[] = [];
  const screenshots: string[] = [];

  try {
    for (const config of configs) {
      const vpStart = Date.now();
      const context = await browser.newContext({
        viewport: { width: config.width, height: config.height },
        colorScheme: config.colorScheme,
        deviceScaleFactor: 1,
      });

      try {
        const page = await context.newPage();
        await page.goto(url, { waitUntil: 'load', timeout: 30000 });
        await waitForPageReady(page);

        const issues = await page.evaluate(runLayoutChecks, {
          viewportWidth: config.width,
          colorScheme: config.colorScheme,
          craft: parsed.values.craft,
        });

        let screenshotPath: string | undefined;
        if (parsed.values.screenshot) {
          await page.evaluate(annotateIssues, issues);
          const suffix = config.colorScheme === 'dark' ? '-dark' : '';
          const filename = `${config.width}${suffix}.png`;
          screenshotPath = path.join(outDir, filename);
          await page.screenshot({ path: screenshotPath, fullPage: true });
          const relativeShot = path.relative(process.cwd(), screenshotPath) || screenshotPath;
          screenshotPath = relativeShot;
          screenshots.push(relativeShot);
        }

        const errors = issues.filter((i) => i.severity === 'error').length;
        const warnings = issues.filter((i) => i.severity === 'warn').length;

        allIssues.push(...issues);
        viewportSummaries.push({
          width: config.width,
          height: config.height,
          colorScheme: config.colorScheme,
          errors,
          warnings,
          durationMs: Date.now() - vpStart,
          ...(screenshotPath ? { screenshotPath } : {}),
        });
      } finally {
        await context.close();
      }
    }
  } catch (err) {
    process.stderr.write(`Scan failed: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(2);
  } finally {
    await browser.close();
  }

  const totalErrors = allIssues.filter((i) => i.severity === 'error').length;
  const totalWarnings = allIssues.filter((i) => i.severity === 'warn').length;
  const result: ScanResult = {
    target,
    url,
    timestamp: new Date().toISOString(),
    durationMs: Date.now() - startTime,
    passed: totalErrors === 0,
    errors: totalErrors,
    warnings: totalWarnings,
    viewports: viewportSummaries,
    issues: allIssues,
    screenshots,
  };

  if (parsed.values.json) {
    process.stdout.write(`${formatJson(result)}\n`);
  } else if (parsed.values.agent) {
    process.stdout.write(`${formatAgent(result)}\n`);
  } else {
    process.stdout.write(formatHuman(result));
  }

  process.exit(totalErrors > 0 ? 1 : 0);
}

main().catch((err) => {
  process.stderr.write(`Unexpected error: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(2);
});
