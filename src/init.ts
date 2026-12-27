import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const INIT_USAGE = `rectlint init - install rectlint agent skills

Usage:
  rectlint init [options]

Options:
  --claude       Install into .claude/skills/ only
  --agents       Install into .agents/skills/ only
  --lint-only    Install engineering/verification skills only (fix, audit, pr-gate, triage, responsive, harden)
  --design-only  Install design/craft skills only (design, craft, motion, copy)
  --force        Overwrite existing modified skill files
  -h, --help     Show this help message

By default, installs all 10 skills/rectlint-* (including nested references/) into both .agents/skills/ and .claude/skills/.
Existing modified files are never overwritten unless --force is passed.
`;

const LINT_SKILLS = new Set([
  'rectlint-audit',
  'rectlint-fix',
  'rectlint-harden',
  'rectlint-pr-gate',
  'rectlint-responsive',
  'rectlint-triage',
]);

const DESIGN_SKILLS = new Set([
  'rectlint-copy',
  'rectlint-craft',
  'rectlint-design',
  'rectlint-motion',
]);

export interface InitOptions {
  claude: boolean;
  agents: boolean;
  lintOnly: boolean;
  designOnly: boolean;
  force: boolean;
  cwd?: string;
}

export type InstallStatus = 'installed' | 'overwritten' | 'unchanged' | 'skipped';

export interface InstallEntry {
  status: InstallStatus;
  relativePath: string;
}

export interface InitResult {
  entries: InstallEntry[];
  installed: number;
  overwritten: number;
  unchanged: number;
  skipped: number;
}

function getBundledSkillsDir(): string {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(currentDir, '..', 'skills');
}

function listSkillDirs(sourceSkillsDir: string): string[] {
  if (!fs.existsSync(sourceSkillsDir) || !fs.statSync(sourceSkillsDir).isDirectory()) {
    throw new Error(`Bundled skills directory not found: ${sourceSkillsDir}`);
  }

  const dirs = fs
    .readdirSync(sourceSkillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith('rectlint-'))
    .map((entry) => entry.name)
    .filter((name) => fs.existsSync(path.join(sourceSkillsDir, name, 'SKILL.md')))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  if (dirs.length === 0) {
    throw new Error(`No rectlint-* skill directories found in: ${sourceSkillsDir}`);
  }

  return dirs;
}

function collectFilesRecursive(baseDir: string, currentDir: string = baseDir): string[] {
  const files: string[] = [];
  const entries = fs
    .readdirSync(currentDir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFilesRecursive(baseDir, fullPath));
    } else if (entry.isFile()) {
      files.push(path.relative(baseDir, fullPath));
    }
  }

  return files;
}

function resolveTargetDirs(options: Pick<InitOptions, 'claude' | 'agents'>): string[] {
  if (!options.claude && !options.agents) {
    return ['.agents/skills', '.claude/skills'];
  }
  const targets: string[] = [];
  if (options.agents) targets.push('.agents/skills');
  if (options.claude) targets.push('.claude/skills');
  return targets;
}

function toPosixPath(value: string): string {
  return value.split(path.sep).join('/');
}

function filterSkillDirs(
  skillNames: string[],
  options: Pick<InitOptions, 'lintOnly' | 'designOnly'>
): string[] {
  if (!options.lintOnly && !options.designOnly) {
    return skillNames;
  }

  const selected = skillNames.filter(
    (name) =>
      (options.lintOnly && LINT_SKILLS.has(name)) ||
      (options.designOnly && DESIGN_SKILLS.has(name))
  );

  if (selected.length === 0) {
    throw new Error('No matching rectlint-* skills found for the selected filter flags.');
  }

  return selected;
}

export function installSkills(options: InitOptions): InitResult {
  const cwd = options.cwd ?? process.cwd();
  const sourceSkillsDir = getBundledSkillsDir();
  const skillNames = filterSkillDirs(listSkillDirs(sourceSkillsDir), options);
  const targetDirs = resolveTargetDirs(options);

  const entries: InstallEntry[] = [];
  let installed = 0;
  let overwritten = 0;
  let unchanged = 0;
  let skipped = 0;

  for (const targetRel of targetDirs) {
    for (const skillName of skillNames) {
      const skillSourceDir = path.join(sourceSkillsDir, skillName);
      const skillFiles = collectFilesRecursive(skillSourceDir);

      for (const relFile of skillFiles) {
        const srcPath = path.join(skillSourceDir, relFile);
        const destPath = path.join(cwd, targetRel, skillName, relFile);
        const displayPath = toPosixPath(path.join(targetRel, skillName, relFile));
        const sourceContent = fs.readFileSync(srcPath);

        if (fs.existsSync(destPath)) {
          const stat = fs.statSync(destPath);
          if (!stat.isFile()) {
            throw new Error(`Destination exists and is not a file: ${displayPath}`);
          }

          const existingContent = fs.readFileSync(destPath);
          if (existingContent.equals(sourceContent)) {
            unchanged += 1;
            entries.push({ status: 'unchanged', relativePath: displayPath });
            continue;
          }

          if (!options.force) {
            skipped += 1;
            entries.push({ status: 'skipped', relativePath: displayPath });
            continue;
          }

          fs.writeFileSync(destPath, sourceContent);
          overwritten += 1;
          entries.push({ status: 'overwritten', relativePath: displayPath });
          continue;
        }

        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        fs.writeFileSync(destPath, sourceContent);
        installed += 1;
        entries.push({ status: 'installed', relativePath: displayPath });
      }
    }
  }

  return { entries, installed, overwritten, unchanged, skipped };
}

export function formatInitResult(result: InitResult): string {
  const lines: string[] = ['', 'rectlint init', ''];

  for (const entry of result.entries) {
    const label = entry.status.padEnd(12);
    if (entry.status === 'skipped') {
      lines.push(`  ${label}${entry.relativePath}  (modified; pass --force to overwrite)`);
    } else {
      lines.push(`  ${label}${entry.relativePath}`);
    }
  }

  const parts: string[] = [];
  if (result.installed > 0) parts.push(`${result.installed} installed`);
  if (result.overwritten > 0) parts.push(`${result.overwritten} overwritten`);
  if (result.unchanged > 0) parts.push(`${result.unchanged} unchanged`);
  if (result.skipped > 0) parts.push(`${result.skipped} skipped`);

  lines.push('');
  const suffix = result.skipped > 0 ? ' (pass --force to overwrite existing files).' : '.';
  lines.push(`Done: ${parts.length > 0 ? parts.join(', ') : 'nothing to do'}${suffix}`);
  lines.push('');

  return lines.join('\n');
}
