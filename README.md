# Laika CMS

<p align="center">
  <strong>The opinionated, self-hosted Decap CMS distribution on top of the Contentia content API</strong>
</p>

<p align="center">
  <a href="https://github.com/laikacms/laikacms/blob/develop/LICENSE"><img src="https://img.shields.io/github/license/laikacms/laikacms" alt="License"></a>
  <a href="https://github.com/laikacms/laikacms/pulse"><img src="https://img.shields.io/github/commit-activity/m/laikacms/laikacms/develop" alt="Commit Activity"></a>
  <a href="https://github.com/laikacms/laikacms/commits/develop"><img src="https://img.shields.io/github/last-commit/laikacms/laikacms/develop" alt="Last Commit"></a>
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
    backend: { name: 'laika', api_root: '/api/decap' },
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
- [Contentia docs](https://contentia.dev/docs/) for the content API itself

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## Releasing

`@laikacms/server` and `laikacli` version independently through changesets. See
[RELEASING.md](./RELEASING.md).

```
pnpm changeset
pnpm changeset version
pnpm release
```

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
