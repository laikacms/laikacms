# AI Agents Guide

Laika CMS is the **opinionated Decap CMS distribution** on top of the
[Contentia](https://contentia.dev) content API. This repository holds only the Laika-specific glue:

- `packages/server` (`@laikacms/server`): `embedded`, an all-in-one filesystem Decap backend built
  on `contentia/server/api`, and `ai`, the chat/session endpoints behind the editor assistant.
- `apps/cli` (`laikacli`): `laika create` (scaffold an app from a starter) and `laika generate`
  (typed TypeScript from the Decap config).
- `starters/`: the six starter apps the wizard copies. Their own pnpm workspace, pinned to published
  versions.
- `docs/` and `apps/website`: laikacms.com/docs and laikacms.com.

Everything generic (repositories, storage backends, serializers, the JSON:API, OAuth2, the Vite and
Astro integrations, git-host adapters, the VS Code extension, the local storage server CLI) lives in
[contentia-dev/contentia](https://github.com/contentia-dev/contentia) and is consumed here as
published `contentia` / `@contentia/*` packages. The admin UI is the
[`@laikacms/decap-cms` fork](https://github.com/laikacms/decap-cms). **Do not reintroduce generic
content-API code here**; send it to Contentia.

## Naming

- "Laika CMS", `@laikacms/*`, laikacms.com: this product and the Decap fork.
- "Contentia", `contentia`, `@contentia/*`, contentia.dev: the content API.
- `createEmbeddedLaika()`, `decapAi()`, the `laika` CLI: Laika names, keep them. `contentiaApi`,
  `ContentiaError`, `ContentiaTask`, the `contentia:` Vite protocol: Contentia names, import them.
- The Decap backend is Contentia's: `createContentiaBackend()` / `resolveContentiaBackend()` from
  `@contentia/decap`, registered under the backend id `'contentia'`. Starters, the `laika create`
  wizard and the docs use it; do not write new code against the fork's older
  `@laikacms/decap-cms/backends/laika` (`createLaikaBackend`, id `'laika'`), which is built on the
  package Contentia replaced.

## Documentation

Docs are in `docs/` (served at laikacms.com/docs). Link to Contentia docs with absolute URLs
(`https://contentia.dev/...`), never relative paths into a tree that is no longer here.

## Code Style

- Files: `kebab-case.ts`
- Classes: `PascalCase`
- Functions: `camelCase`
- Use `workspace:*` for internal dependencies
- Use `catalog:` for shared dependencies

## Do NOT

- Add heavy dependencies without discussion
- Expose Effect types in public APIs
- **Let Effect drift from Contentia.** The `effect` and `@effect/*` catalog ranges must equal the
  `effect` range the installed `contentia` declares, and packages take Effect from the catalog only.
  `pnpm check:effect` enforces it in the pre-push hook and at the start of `pnpm release`. Upgrading
  Contentia and its Effect range is one change.
- **Create `.github/workflows/*.yml` files.** GitHub Actions billing is frozen fleet-wide
  (2026-06-17). New checks belong in husky hooks / `package.json` scripts. Existing workflows are
  grandfathered — do not delete them. The only override is a commit message containing
  `[owner-approved-workflow]`.

## Recoverable warnings

Contentia's `ContentiaTask` / `ContentiaStream` carry recoverable warnings alongside results. When
code here delegates to a Contentia repository inside a `make` body, use the forwarding drainers
(`ContentiaTask.runValueForwarding`, `ContentiaStream.runCollectForwarding`) so warnings reach the
outer caller. The Decap backend's `onWarning` option (`createContentiaBackend({ onWarning })` in
`@contentia/decap`) is the attach point for routing them into observability; tag with
`laika.warning.code` / `laika.warning.title` and count with a `laika_warning_total` metric labelled
by `code`, never by `message`.
