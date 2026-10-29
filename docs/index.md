# Welcome to <span class="laika-accent">Laika CMS</span>

Laika CMS is an opinionated, self-hosted CMS: the
[`@laikacms/decap-cms`](https://github.com/laikacms/decap-cms) admin UI on top of the
[Contentia](https://contentia.dev) content API. You keep your content in a storage backend you
choose, Contentia serves it as a JSON:API, and Laika CMS gives editors a Decap admin that talks to
it.

## What lives where

| Layer                                  | Package                                       | Docs                                                              |
| -------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------- |
| Admin UI (the Decap fork)              | `@laikacms/decap-cms`                         | [Fork overview](./guides/fork)                                    |
| Laika CMS server pieces                | `@laikacms/server` (`embedded`, `ai`)         | [Quickstart](./guides/quickstart-fs), [AI](./guides/ai-assistant) |
| Scaffolding                            | `laikacli` (`laika create`, `laika generate`) | [Starter templates](./contributing/starters)                      |
| Content API, storage, auth, Vite/Astro | `contentia`, `@contentia/*`                   | [contentia.dev](https://contentia.dev/)                           |

## Start here

- **[Self-Hosting Quickstart](./guides/quickstart-fs)**: a plain Node.js server with filesystem
  storage and the Decap admin, no cloud account.
- **[Guides](./guides/)**: standalone Workers, serving the admin shell, authentication, widgets,
  framework bridges, the AI assistant.
- **[`npx laikacli create`](./contributing/starters)**: scaffold one of the six starters and pick
  the backends, widgets and locales the admin should load.

## Getting Help

- **GitHub Issues** — For bugs and feature requests
- **GitHub Discussions** — For questions and discussions
- **Contributing** — See
  [CONTRIBUTING.md](https://github.com/laikacms/laikacms/blob/develop/CONTRIBUTING.md)
