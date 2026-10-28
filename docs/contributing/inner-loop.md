# Inner loop

## Commands

All of these run through [Turborepo](https://turbo.build/) at the workspace root, so each only
rebuilds/retests the packages affected by your change (see `turbo.json`).

| Command             | What it does                                                                   |
| ------------------- | ------------------------------------------------------------------------------ |
| `pnpm build`        | `turbo run build` — compiles every package (`tsc`), Astro/VitePress sites too. |
| `pnpm test`         | `turbo run test` — builds first, then `vitest run` per package.                |
| `pnpm typecheck`    | `turbo run typecheck` — `tsc --noEmit` per package.                            |
| `pnpm lint`         | `eslint --cache --config eslint.config.mjs .` across the whole repo.           |
| `pnpm lint:fix`     | Same, with `--fix`.                                                            |
| `pnpm format`       | `dprint fmt` — formats TS/JS/JSON/Markdown/TOML per `dprint.json`.             |
| `pnpm format:check` | Same, without writing — fails if anything is unformatted.                      |
| `pnpm dev`          | `turbo watch dev` — watch-mode build across the workspace.                     |
| `pnpm coverage`     | `turbo run test` with v8 coverage reporters.                                   |

Per-package equivalents work too, e.g. `pnpm --filter @laikacms/server test` or
`pnpm --filter laikacli typecheck`.

Before pushing, run at minimum:

```bash
pnpm typecheck && pnpm lint && pnpm test
```

— this mirrors the `pre-push` hook (see [Landing a PR](./landing-a-pr)), so a clean local run means
the hook will pass too.

## Where code lives

```
packages/server/src/
  embedded/   createEmbeddedLaika — filesystem storage + Decap config seeding over @contentia/server/api
  ai/         decapAi — chat and session endpoints for the editor assistant
apps/cli/src/
  commands.ts create + generate commands
  bootstrap.ts starter copying and dependency wiring
  cms/        the Decap adapter: config discovery, codegen, backend/widget/locale catalogs
starters/     the starter apps `laika create` copies
```

Tests live next to the code they cover as `*.test.ts`, run by `vitest run` from that package's root.
Anything about repositories, storage backends or the JSON:API belongs in
[Contentia](https://github.com/contentia-dev/contentia), not here.

## Docs for a package you're changing

Document the feature on the `docs/` page for that feature (a guide, an adapter, or a reference
page), not on a page per package. If the feature needs an extra install, show the install command
there.
