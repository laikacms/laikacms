# Laika CMS

<p align="center">
  <strong>The opinionated, self-hosted Decap CMS distribution on top of the Contentia content API</strong>
</p>

<p align="center">
  <a href="https://github.com/laikacms/laikacms/blob/develop/LICENSE"><img src="https://img.shields.io/github/license/laikacms/laikacms" alt="License"></a>
  <a href="https://github.com/laikacms/laikacms/pulse"><img src="https://img.shields.io/github/commit-activity/m/laikacms/laikacms/develop" alt="Commit Activity"></a>
  <a href="https://github.com/laikacms/laikacms/commits/develop"><img src="https://img.shields.io/github/last-commit/laikacms/laikacms/develop" alt="Last Commit"></a>
</p>
<p align="center">
  <img
    src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Flaikacms%2Flaikacms%2Fdevelop%2Fpackage.json&amp;query=%24.engines.node&amp;label=node&amp;color=brightgreen"
    alt="Node.js"
  >
  <img
    src="https://img.shields.io/badge/dynamic/regex?url=https%3A%2F%2Fraw.githubusercontent.com%2Flaikacms%2Flaikacms%2Fdevelop%2Fpackage.json&amp;search=%22packageManager%22%5Cs%2A%3A%5Cs%2A%22pnpm%40%28%5B%5E%22%5D%2B%29%22&amp;replace=%241&amp;label=pnpm&amp;color=orange"
    alt="pnpm"
  >
  <a href="https://github.com/laikacms/laikacms/network/dependencies"><img src="https://img.shields.io/badge/dependencies-view-blue" alt="View dependencies"></a>
</p>
<p align="center">
  <a href="https://scorecard.dev/viewer/?uri=github.com/laikacms/laikacms"><img src="https://api.scorecard.dev/projects/github.com/laikacms/laikacms/badge" alt="OpenSSF Scorecard"></a>
  <a href="https://socket.dev/npm/package/@laikacms/server"><img src="https://socket.dev/api/badge/npm/package/@laikacms/server" alt="Socket supply-chain score"></a>
  <a href="https://sonarcloud.io/summary/overall?id=echo-sierra-studio_laika-cms"><img src="https://sonarcloud.io/api/project_badges/measure?project=echo-sierra-studio_laika-cms&amp;metric=security_rating" alt="Security Rating"></a>
  <a href="https://sonarcloud.io/summary/overall?id=echo-sierra-studio_laika-cms"><img src="https://sonarcloud.io/api/project_badges/measure?project=echo-sierra-studio_laika-cms&amp;metric=vulnerabilities" alt="Vulnerabilities"></a>
  <a href="https://sonarcloud.io/summary/overall?id=echo-sierra-studio_laika-cms"><img src="https://sonarcloud.io/api/project_badges/measure?project=echo-sierra-studio_laika-cms&amp;metric=alert_status" alt="Quality Gate"></a>
</p>

---

Laika CMS is three repositories working together:

| Piece                       | Repository                                                            | Packages                                     |
| --------------------------- | --------------------------------------------------------------------- | -------------------------------------------- |
| The admin UI (Decap fork)   | [laikacms/decap-cms](https://github.com/laikacms/decap-cms)           | `@laikacms/decap-cms`                        |
| The content API             | [contentia-dev/contentia](https://github.com/contentia-dev/contentia) | `contentia`, `@contentia/*`                  |
| The opinionated glue (here) | [laikacms/laikacms](https://github.com/laikacms/laikacms)             | `@laikacms/server`, `laikacli`, the starters |

This repository holds only what is specific to Laika CMS as a product. Anything generic about
content, storage, the JSON:API, authentication or framework integrations lives in Contentia and is
consumed here as published packages.

## Quick Start

```bash
npx laikacli create
```

The wizard copies a starter, asks which Decap backends, widgets and locales the admin should load,
and writes the app's `src/cms.ts`. Or wire the embedded backend by hand:

```typescript
import { createEmbeddedLaika } from '@laikacms/server/embedded';
import { resolve } from 'node:path';

const laika = createEmbeddedLaika({
  contentDir: resolve(process.cwd(), 'content'),
  basePath: '/api/decap',
  auth: { mode: 'dev' },
  decapConfig: {
    backend: { name: 'contentia', api_root: '/api/decap' },
    collections: [/* ... */],
  },
});

await laika.ensureReady();
export default { fetch: laika.fetch };
```

See the [Self-Hosting Quickstart](./docs/guides/quickstart-fs.md) for the complete walkthrough,
including serving the admin bundle.

## What is in this repo

| Path              | What it is                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| `packages/server` | `@laikacms/server`: `embedded` (all-in-one filesystem backend) and `ai` (editor assistant server) |
| `apps/cli`        | `laikacli`: `laika create` (scaffold from a starter) and `laika generate` (typed Decap config)    |
| `starters/`       | The six download-and-go starters the wizard copies from                                           |
| `docs/`           | The guides served at laikacms.com/docs                                                            |
| `apps/website`    | The marketing site at laikacms.com                                                                |

## Documentation

- **[LLM-GUIDE.md](./LLM-GUIDE.md) — start here if you're an LLM/agent or want the 5-minute
  version**
- [Guides](./docs/guides/index.md): quickstart, standalone Worker, admin shell, auth, widgets, AI
- [Starter templates](./docs/contributing/starters.md)
- [Contentia docs](https://contentia.dev/) for the content API itself

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## Versions and upgrades

`@laikacms/server` and `laikacli` follow semantic versioning, each on its own version line. A change
that can break an app (a removed import path, a renamed option or command, a changed default) ships
as a major release, or a minor one while a package is on `0.x`. Its changelog entry says what to
change:

- [`@laikacms/server` changelog](./packages/server/CHANGELOG.md)
- [`laikacli` changelog](./apps/cli/CHANGELOG.md)

This README and the guides follow the `develop` branch, which can be ahead of the latest release.
The README on each package's npm page is the one that shipped with that version. `pnpm check:docs`
checks every import path in the docs against the versions this repository installs.

Laika CMS builds on Contentia, which is in alpha. Pin exact versions (`pnpm add -E`), commit your
lockfile, and upgrade one package at a time with its changelog open.

[RELEASING.md](./RELEASING.md) has the bump rules.

## History

Laika predates LLMs. I started it in 2016 with the schema-to-form generator I used for client CMS
systems. Once I could model a client's content schema with a higher-order schema, I had a
content-model editor—a Turing-complete schema-to-form generator, if you will. That started the
rabbit hole toward a perfectly loosely coupled CMS.

I came close to releasing it roughly eight years ago, during the JAMstack era. The scale and
maintenance of the monorepo caught up with me, together with the technical debt from all my earlier
mistakes and bad assumptions. Trimming it further would have destroyed the mechanics that made it
worth using.

In 2026 the content API became its own project, [Contentia](https://contentia.dev), and Laika CMS
became what it always wanted to be: the opinionated CMS on top of it.

## License

MIT
