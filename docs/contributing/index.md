# Contributing

Notes for people working _on_ Laika rather than _with_ it. If you're building an app that uses
Laika, see the [Guides](../guides/) instead — this section is for changes to this repo.

## Orientation

Laika CMS is the opinionated Decap CMS distribution built on [Contentia](https://contentia.dev), the
content API. This monorepo carries the Laika-specific pieces:

| Package / app           | What it is                                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| `@laikacms/server`      | `embedded` (all-in-one filesystem Decap backend) and `ai` (the editor assistant's chat endpoints). |
| `laikacli`              | `laika create` (scaffold an app from a starter) and `laika generate` (typed Decap config).         |
| `starters/`             | The six download-and-go starter apps the wizard copies from.                                       |
| `docs/`, `apps/website` | This documentation site and the marketing site, both in the same pnpm workspace.                   |

The content API itself (repositories, storage backends, the JSON:API, OAuth2, the Vite and Astro
integrations, the git-host adapters) lives in the
[Contentia repository](https://github.com/contentia-dev/contentia) and is consumed here as published
`contentia` / `@contentia/*` packages. The admin UI is the
[`@laikacms/decap-cms` fork](https://github.com/laikacms/decap-cms), also its own repository.

## Guide

1. [Local setup](./local-setup) — clone, install, build.
2. [Inner loop](./inner-loop) — test, lint, typecheck, dev, and where to add code.
3. [Landing a PR](./landing-a-pr) — branch naming, changesets, commit convention, CI checks.
4. [House style](./house-style) — the conventions a reviewer will hold you to.

Other pages in this section:

- **[Starter templates](./starters)** — status of the `starter-*` reference apps and the core
  building blocks they demonstrated.

Design decisions (ADRs, incident write-ups) are recorded internally, not on this public site.

The full contribution workflow also lives in
[CONTRIBUTING.md](https://github.com/laikacms/laikacms/blob/develop/CONTRIBUTING.md) at the repo
root.
