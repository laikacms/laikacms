#!/usr/bin/env node
/**
 * Guard: every first-party import path shown in the docs must exist in the version this workspace
 * installs. A quickstart that imports a subpath the package no longer exports (or a package that
 * was renamed or folded away) is the first thing a reader copies, and the first thing that breaks.
 *
 * Checks the tracked Markdown (README, guides, package READMEs) for:
 *   - import specifiers in fenced code blocks (`from '…'`, `import '…'`, `import('…')`,
 *     `declare module '…'`),
 *   - package names in install commands in fenced code blocks (`pnpm add …`, `npm install …`),
 *   - inline code spans that name a first-party package or import path (`contentia`,
 *     `contentia/storage/fs`); a bare package name only has to exist.
 *
 * A specifier passes when its package is a workspace package or is installed in a workspace
 * `node_modules`, and the subpath matches that package.json's `exports`. First-party packages
 * released from other repositories that this workspace deliberately does not install are listed
 * in NOT_INSTALLED_HERE and reported as unchecked on every run, never silently.
 *
 * Run: node scripts/check-doc-imports.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Packages this repo or its upstreams publish. Third-party imports are not checked. */
const FIRST_PARTY = /^(contentia|laikacms|laikacli|@contentia\/[^/]+|@laikacms\/[^/]+)$/;

/** First-party packages released from other repositories and not installed here. */
const NOT_INSTALLED_HERE = new Map([
  ['@laikacms/decap-cms', 'the Decap fork, released from laikacms/decap-cms'],
  ['@laikacms/decap-cms-llm-dulla', 'unpublished; the AI guide vendors it from the fork'],
  ['@laikacms/git-gateway', 'released from its own repository'],
  ['@contentia/vite-plugin', "Contentia's Vite integration; nothing here depends on it"],
]);

/**
 * First-party packages only the starters install. They are checked against the starters' install
 * when it exists (`pnpm build:starters` creates it) and reported as unchecked when it does not.
 */
const STARTERS_ONLY = new Map([
  ['@contentia/decap', 'installed by the starters only; run `pnpm build:starters` to check it'],
]);
const STARTER_INSTALL_DIRS = ['starters/starter-hono-blog', 'starters/starter-astro-blog'];

/**
 * Historical records describe the code as it was; they are allowed to name old paths. Starters are
 * their own workspace, type-checked by `pnpm build:starters` against their own installs.
 */
const SKIP = [/(^|\/)CHANGELOG\.md$/, /^\.changeset\//, /^starters\//, /^docs\/contributing\/(adrs|learnings)\//];

const WORKSPACE_DIRS = ['.', 'packages/server', 'apps/cli', 'apps/website', 'docs'];

const workspacePackages = new Map();
for (const dir of WORKSPACE_DIRS) {
  const manifest = join(root, dir, 'package.json');
  if (!existsSync(manifest)) continue;
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'));
  if (pkg.name) workspacePackages.set(pkg.name, pkg);
}

const manifestCache = new Map();
function findManifest(name) {
  if (manifestCache.has(name)) return manifestCache.get(name);
  let pkg = workspacePackages.get(name);
  const installDirs = STARTERS_ONLY.has(name) ? STARTER_INSTALL_DIRS : WORKSPACE_DIRS;
  for (const dir of installDirs) {
    if (pkg) break;
    const manifest = join(root, dir, 'node_modules', name, 'package.json');
    if (existsSync(manifest)) pkg = JSON.parse(readFileSync(manifest, 'utf8'));
  }
  manifestCache.set(name, pkg);
  return pkg;
}

function splitSpecifier(specifier) {
  const parts = specifier.split('/');
  const nameLength = specifier.startsWith('@') ? 2 : 1;
  const name = parts.slice(0, nameLength).join('/');
  const rest = parts.slice(nameLength).join('/');
  return { name, subpath: rest ? `./${rest}` : '.' };
}

function isExported(pkg, subpath) {
  const { exports } = pkg;
  if (exports === undefined) return true; // no exports map: every file is reachable
  const isSubpathMap = typeof exports === 'object' && Object.keys(exports).some(k => k.startsWith('.'));
  if (!isSubpathMap) return subpath === '.';
  for (const [key, target] of Object.entries(exports)) {
    if (target === null) continue;
    if (key === subpath) return true;
    const star = key.indexOf('*');
    if (star === -1) continue;
    const prefix = key.slice(0, star);
    const suffix = key.slice(star + 1);
    if (
      subpath.length > prefix.length + suffix.length && subpath.startsWith(prefix) && subpath.endsWith(suffix)
    ) {
      return true;
    }
  }
  return false;
}

const IMPORT_PATTERNS = [
  /\bfrom\s+['"]([^'"]+)['"]/g,
  /\bimport\s+['"]([^'"]+)['"]/g,
  /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\bdeclare\s+module\s+['"]([^'"]+)['"]/g,
];
const INSTALL_COMMAND = /^\s*(?:\$\s*)?(?:pnpm|npm|yarn|bun)\s+(?:add|install|i)\s+(.*)$/;
const SPECIFIER = /^(@[a-z0-9-]+\/[a-z0-9.-]+|[a-z0-9.-]+)(\/[A-Za-z0-9._-]+)*$/;

/** Strips a version or dist-tag suffix: `@laikacms/decap-cms@alpha` → `@laikacms/decap-cms`. */
function stripVersion(arg) {
  const at = arg.indexOf('@', arg.startsWith('@') ? 1 : 0);
  return at === -1 ? arg : arg.slice(0, at);
}

function* references(text) {
  const lines = text.split('\n');
  let inFence = false;
  for (const [index, line] of lines.entries()) {
    const lineNumber = index + 1;
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) {
      for (const pattern of IMPORT_PATTERNS) {
        for (const match of line.matchAll(pattern)) yield { specifier: match[1], lineNumber };
      }
      const install = INSTALL_COMMAND.exec(line);
      if (install) {
        for (const arg of install[1].split(/\s+/)) {
          if (!arg || arg.startsWith('-')) continue;
          yield { specifier: stripVersion(arg), lineNumber, nameOnly: true };
        }
      }
      continue;
    }
    // In prose, `contentia` names the package; `contentia/storage/fs` names an import path.
    for (const match of line.matchAll(/`([^`\s]+)`/g)) {
      if (!SPECIFIER.test(match[1])) continue;
      yield { specifier: match[1], lineNumber, nameOnly: splitSpecifier(match[1]).subpath === '.' };
    }
  }
}

const files = execFileSync('git', ['ls-files', '-z', '--', '*.md', '*.mdx'], { cwd: root, encoding: 'utf8' })
  .split('\0')
  .filter(file => file && !SKIP.some(pattern => pattern.test(file)));

const problems = [];
const unchecked = new Map();
let checked = 0;

for (const file of files) {
  const text = readFileSync(join(root, file), 'utf8');
  for (const { specifier, lineNumber, nameOnly } of references(text)) {
    const { name, subpath } = splitSpecifier(specifier);
    if (!FIRST_PARTY.test(name)) continue;
    if (NOT_INSTALLED_HERE.has(name)) {
      unchecked.set(name, (unchecked.get(name) ?? 0) + 1);
      continue;
    }
    const pkg = findManifest(name);
    if (!pkg && STARTERS_ONLY.has(name)) {
      unchecked.set(name, (unchecked.get(name) ?? 0) + 1);
      continue;
    }
    checked++;
    const where = `${file}:${lineNumber}`;
    if (!pkg) {
      problems.push(`${where}  ${name} is not a workspace package or an installed dependency`);
    } else if (!nameOnly && !isExported(pkg, subpath)) {
      problems.push(`${where}  ${specifier} is not exported by ${name}@${pkg.version}`);
    }
  }
}

for (const [name, count] of unchecked) {
  console.log(`not checked: ${name} (${count} references; ${NOT_INSTALLED_HERE.get(name) ?? STARTERS_ONLY.get(name)})`);
}

if (problems.length > 0) {
  console.error(`\n${problems.length} doc import path(s) do not match the installed versions:\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  console.error(
    '\nFix the path in the doc, or install the package in the workspace that the doc is about.',
  );
  process.exit(1);
}

console.log(`check-doc-imports: ${checked} first-party references in ${files.length} files match.`);
