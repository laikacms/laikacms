# Laika CMS starters

Download-and-go templates. Each starter is a small, self-contained blog showing one way LaikaCMS is
wired into a framework, runtime, or storage backend. Nothing here depends on this monorepo's
workspace.

**Always create apps through the wizard**, not by copying a folder:

```bash
npx laikacli create
```

The wizard picks the starter, then asks which CMS **backends, widgets, and locales** to install and
generates the app's `src/cms.ts` from that selection (flags `--backends`/`--widgets`/`--locales` or
`--yes` skip the prompts). Every starter boots the **bare, non-laika Decap app**
(`@laikacms/decap-cms/laika-app/bare`) — no CDN bundle, no laika-styled chrome — and registers only what
`src/cms.ts` lists, so the admin bundle contains exactly what the site uses.

> **Curated 6 of ~140 (LCMS-455).** In June 2026 the ~160 `starter-*` reference apps were moved out
> of the monorepo. This is the curated set of six, each mapped to a Getting Started section and
> (eventually) embedded as a StackBlitz preview. The remaining **~134 are deferred, not dropped** —
> they'll be migrated as demand warrants.

## The starters

| Starter | Docs section | Demonstrates |
| --- | --- | --- |
| [`starter-vite-react-blog`](./starter-vite-react-blog) | Server → bare Node.js | SSR with bare Express + React, no meta-framework |
| [`starter-opfs-blog`](./starter-opfs-blog) | Client → local-first | serverless in-browser storage: OPFS or a picked local folder (`storage/web-fs`) |
| [`starter-hono-blog`](./starter-hono-blog) | Server (default) | secure-by-default `decap-api` proxy |
| [`starter-workers-blog`](./starter-workers-blog) | Server → edge | runtime-agnostic Cloudflare deploy |
| [`starter-astro-blog`](./starter-astro-blog) | Static | build-time compilation via the vite plugin |
| [`starter-github-blog`](./starter-github-blog) | Grows into | DB-free, git-backed collections |

## Working in this directory

This directory is its **own pnpm workspace**
([`pnpm-workspace.yaml`](./pnpm-workspace.yaml)): running `pnpm install` here (or inside a starter)
never climbs up into the monorepo's root workspace, and gets its own lockfile and `node_modules`.
In the canonical state, starters install against **published** LaikaCMS versions so they resolve
exactly what a user who downloaded one folder would get. `pnpm build:starters` at the repo root
validates them against the working-tree `@laikacms/server`.

```sh
cd starters
pnpm install          # one isolated install for all starters
pnpm -r typecheck     # or -F @laikacms/starter-<name> for one
```

Note: `pnpm clean` at the repo root removes `node_modules` everywhere, including here — just re-run
`pnpm install` in this directory afterwards.

## Why not the (monorepo) workspace?

A starter has to install for someone who cloned _just that folder_, so its `package.json` references
**published** versions as caret ranges (`"contentia": "^0.1.0-alpha.2"`, `"@laikacms/server": "^6.0.0"`) — never `workspace:`,
`catalog:`, `link:`, or `file:` protocols, which only resolve inside this repo.

Those ranges are kept current automatically: the root `version` script runs
`changeset version && node scripts/sync-starter-versions.mjs`, so every release rewrites each
starter's `@laikacms/*` dependency to the just-published version (the `contentia` / `@contentia/*`
ranges follow Contentia's releases). CI enforces it with
`pnpm check:starters` (`scripts/check-starter-versions.mjs`), which fails on version drift or any
workspace-protocol dependency.

