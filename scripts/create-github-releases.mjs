#!/usr/bin/env node
// Creates a GitHub release for every package `changeset publish` just published.
//
// `changeset publish` tags each package it publishes as `<name>@<version>` on the
// current commit. For each of those tags this creates a release with the same
// name, the package's changelog entry as its notes and, when `pnpm gen-sbom` has
// written one, the package's SBOM attached. A release that already exists is left
// alone, so the script can be re-run. Run by .github/workflows/release.yml; needs
// `gh` and a GH_TOKEN that may write releases.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8' });

const exists = tag => {
  try {
    execFileSync('gh', ['release', 'view', tag], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

/** The body of the `## <version>` section of a changeset changelog. */
const changelogEntry = (file, version) => {
  if (!existsSync(file)) return '';
  const lines = readFileSync(file, 'utf8').split('\n');
  const start = lines.findIndex(line => line.trim() === `## ${version}`);
  if (start === -1) return '';
  const length = lines.slice(start + 1).findIndex(line => line.startsWith('## '));
  return lines.slice(start + 1, length === -1 ? undefined : start + 1 + length).join('\n').trim();
};

const tags = new Set(run('git', ['tag', '--points-at', 'HEAD']).split('\n').filter(Boolean));
const packages = JSON.parse(run('pnpm', ['ls', '-r', '--depth', '-1', '--json']));
const notesDir = mkdtempSync(join(tmpdir(), 'release-notes-'));

for (const { name, version, path } of packages) {
  // The workspace root has no name.
  const tag = `${name}@${version}`;
  if (!name || !tags.has(tag)) continue;
  if (exists(tag)) {
    console.log(`[release] ${tag} already has a release`);
    continue;
  }

  const notes = join(notesDir, `${name.replaceAll('/', '-')}.md`);
  writeFileSync(notes, changelogEntry(join(path, 'CHANGELOG.md'), version) || `Release ${tag}.`);

  const args = ['release', 'create', tag, '--verify-tag', '--title', tag, '--notes-file', notes];
  if (version.includes('-')) args.push('--prerelease');
  // Same file name as scripts/generate-sbom.mjs writes.
  const sbom = join('sbom', `${name.replace('@laikacms/', 'laikacms-')}.cdx.json`);
  if (existsSync(sbom)) args.push(sbom);

  console.log(`[release] creating ${tag}`);
  execFileSync('gh', args, { stdio: 'inherit' });
}
