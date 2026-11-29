#!/usr/bin/env node
/**
 * Guard: this workspace runs on the same Effect release as the Contentia it installs.
 *
 * Contentia's repositories hand back Effect values (`ContentiaTask`, `ContentiaStream`), and
 * `@laikacms/server` and `laikacli` use Effect themselves. Two Effect copies in one process do not
 * recognise each other's values, and Effect renames APIs between releases, so a drifted range
 * either breaks at runtime or ships a package that installs a second copy next to Contentia's.
 *
 * Fails when:
 *   1. the `effect` range in the pnpm catalog differs from the one the installed `contentia`
 *      declares,
 *   2. an `@effect/*` catalog entry is on a different range than `effect` (they release together),
 *   3. a workspace package pins `effect` or `@effect/*` itself instead of using the catalog, or
 *   4. the lockfile resolves more than one `effect` version.
 *
 * Runs in the pre-push hook and at the start of `pnpm release`.
 *
 * Run: node scripts/check-effect-sync.mjs
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFileSync(join(root, file), 'utf8');

const WORKSPACE_DIRS = ['packages/server', 'apps/cli', 'apps/website', 'docs'];
const DEP_FIELDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
const isEffect = name => name === 'effect' || name.startsWith('@effect/');

const problems = [];

// What the installed Contentia asks for.
const contentiaManifest = WORKSPACE_DIRS
  .map(dir => join(root, dir, 'node_modules', 'contentia', 'package.json'))
  .find(existsSync);
if (!contentiaManifest) {
  console.error('check-effect-sync: contentia is not installed. Run `pnpm install` first.');
  process.exit(1);
}
const contentia = JSON.parse(readFileSync(contentiaManifest, 'utf8'));
const wanted = contentia.dependencies?.effect ?? contentia.peerDependencies?.effect;
if (!wanted) {
  console.error(`check-effect-sync: contentia@${contentia.version} declares no effect dependency.`);
  process.exit(1);
}

// 1 + 2. The catalog entries.
const catalog = new Map();
for (
  const match of read('pnpm-workspace.yaml').matchAll(/^\s+["']?((?:@effect\/)?[a-z-]+)["']?:\s*["']([^"']+)["']\s*$/gm)
) {
  if (isEffect(match[1])) catalog.set(match[1], match[2]);
}
if (!catalog.has('effect')) {
  problems.push('pnpm-workspace.yaml has no `effect` catalog entry.');
}
for (const [name, range] of catalog) {
  if (range !== wanted) {
    problems.push(
      `pnpm-workspace.yaml: catalog "${name}" is "${range}", contentia@${contentia.version} uses effect "${wanted}".`,
    );
  }
}

// 3. No package pins Effect on its own.
for (const dir of ['.', ...WORKSPACE_DIRS]) {
  const file = join(dir, 'package.json');
  if (!existsSync(join(root, file))) continue;
  const pkg = JSON.parse(read(file));
  for (const field of DEP_FIELDS) {
    for (const [name, range] of Object.entries(pkg[field] ?? {})) {
      if (isEffect(name) && !range.startsWith('catalog:')) {
        problems.push(`${file}: ${field}.${name} is "${range}"; use "catalog:default" so it follows Contentia.`);
      }
    }
  }
}

// 4. One resolved copy.
const resolved = new Set();
for (const match of read('pnpm-lock.yaml').matchAll(/^ {2}'?effect@([^:('\s]+)/gm)) resolved.add(match[1]);
if (resolved.size !== 1) {
  problems.push(
    `pnpm-lock.yaml resolves ${resolved.size} effect versions (${
      [...resolved].join(', ') || 'none'
    }); expected exactly one.`,
  );
}

if (problems.length > 0) {
  console.error('\nEffect is out of sync with Contentia:\n');
  for (const problem of problems) console.error(`  ${problem}`);
  console.error(
    `\nSet the effect and @effect/* catalog entries in pnpm-workspace.yaml to "${wanted}", run \`pnpm install\`,`
      + '\nthen fix what `pnpm typecheck` reports.\n',
  );
  process.exit(1);
}

console.log(
  `check-effect-sync: effect ${[...resolved][0]} (catalog "${wanted}") matches contentia@${contentia.version}.`,
);
