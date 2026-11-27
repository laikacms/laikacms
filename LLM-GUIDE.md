# Laika CMS for LLMs and Agents

A condensed entry point for anyone (LLM or human) bootstrapping a Laika CMS app in under five
minutes. If you're a coding agent dropped into a repo that wants to use Laika CMS, **read this
first**, then [`docs/contributing/starters.md`](./docs/contributing/starters.md), then the specific
guide you need under [`docs/guides/`](./docs/guides/index.md).

For the content API underneath (repositories, storage backends, the JSON:API, auth, the Vite and
Astro integrations) read Contentia's guide:
[contentia-dev/contentia/LLM-GUIDE.md](https://github.com/contentia-dev/contentia/blob/develop/LLM-GUIDE.md).

---

## 1. The two-minute mental model

Laika CMS is **three layers from three repositories**:

```
┌───────────────────────────────────────────────────────────────┐
│  Admin UI      @laikacms/decap-cms          (the Decap fork)  │
│  ─ registers createContentiaBackend() → talks JSON:API to…    │
├───────────────────────────────────────────────────────────────┤
│  Laika glue    @laikacms/server             (this repo)       │
│  ─ embedded: createEmbeddedLaika() — FS storage + config seed │
│  ─ ai:       decapAi() — the editor assistant's endpoints     │
├───────────────────────────────────────────────────────────────┤
│  Content API   contentia, @contentia/*      (contentia.dev)   │
│  ─ contentiaApi() over Storage/Documents/Assets repositories  │
│  ─ storage backends: fs, r2, s3, webdav, drizzle, github, …   │
│  ─ contentiaOauth2(), Vite plugin, Astro integration          │
│  ─ @contentia/decap: the Decap backend the admin registers    │
└───────────────────────────────────────────────────────────────┘
```

Pick a storage backend from Contentia, expose it through `contentiaApi(...)` (or let
`createEmbeddedLaika()` do that for the filesystem), serve the Decap admin bundle, and point its
`contentia` backend (`@contentia/decap`) at the API.

## 2. Three ways to start

### a) The wizard (recommended)

```sh
npx laikacli create
```

Copies one of the starters in [`starters/`](./starters/README.md), asks which Decap **backends**,
**widgets** and **locales** to register, and writes `src/cms.ts` accordingly. Flags (`--starter`,
`--backends`, `--widgets`, `--locales`, `--yes`) make it scriptable.

### b) Embedded filesystem backend (Node.js)

```ts
import { createEmbeddedLaika } from '@laikacms/server/embedded';
import { resolve } from 'node:path';

const laika = createEmbeddedLaika({
  contentDir: resolve(process.cwd(), 'content'),
  basePath: '/api/decap',
  auth: { mode: 'dev' }, // `mode: 'token'` + `authenticate` in production
  decapConfig: {
    backend: { name: 'contentia', api_root: '/api/decap' },
    media_folder: 'public/uploads',
    public_folder: '/uploads',
    collections: [/* Decap collections */],
  },
});

await laika.ensureReady();
// mount laika.fetch on /api/decap/*; laika.documents / .storage / .assets for SSR
```

Full walkthrough, including building and serving the admin bundle:
[`docs/guides/quickstart-fs.md`](./docs/guides/quickstart-fs.md).

### c) Bring your own storage (edge runtimes, other backends)

Wire `contentiaApi(...)` from `contentia/server/api` over any Contentia storage repository and
register `createContentiaBackend()` in the admin. See
[`docs/guides/standalone-worker.md`](./docs/guides/standalone-worker.md) and
[`docs/guides/admin-shell.md`](./docs/guides/admin-shell.md).

## 3. The admin bundle

Every starter boots the **bare** app (`@laikacms/decap-cms/laika-app/bare`) and registers only what
`src/cms.ts` lists:

```ts
import { createContentiaBackend } from '@contentia/decap';
import { CMS, init } from '@laikacms/decap-cms/laika-app/bare';
import DecapCmsWidgetString from '@laikacms/decap-cms/widgets/string';

CMS.registerBackend('contentia', createContentiaBackend());
CMS.registerWidget(DecapCmsWidgetString.Widget());
init({ config: { backend: { name: 'contentia', api_root: '/api/decap' }, collections: [] } });
```

The backend comes from `@contentia/decap`, registered under the id `'contentia'`; the matching Decap
config block is `backend: { name: 'contentia', api_root }`. The fork's own docs:
[laikacms/decap-cms](https://github.com/laikacms/decap-cms#readme).

## 4. Auth

- **Dev**: `auth: { mode: 'dev' }` accepts the shared bearer `DEFAULT_DEV_TOKEN`
  (`dev-local-laika-token`). Never ship it.
- **Production**: `auth: { mode: 'token', authenticate }` with your own session lookup, or mount
  Contentia's `contentiaOauth2(...)` (`contentia/server/oauth2`) for PKCE login with passkeys, TOTP
  and email. See [`docs/guides/auth.md`](./docs/guides/auth.md).

## 5. AI assistant

Mount `decapAi(...)` from `@laikacms/server/ai` (optional `ai` + `@ai-sdk/*` peers) and register the
`Dulla` transport (`@laikacms/decap-cms-llm-dulla`) in the admin. See
[`docs/guides/ai-assistant.md`](./docs/guides/ai-assistant.md).

## 6. Gotchas

- `createEmbeddedLaika()` is Node.js-only. Workers and Deno use `contentiaApi(...)` directly.
- Await `laika.ensureReady()` before serving: it seeds `config.yml` on first boot.
- The admin must be served from the same origin as the API, or `cors` must be configured on
  `contentiaApi`.
- `laika generate` turns `config.yml` into a typed `config.gen.ts`; `--watch` keeps it fresh.
- Everything about repositories, storage, pagination, warnings and the JSON:API is Contentia's;
  check its guide before assuming behaviour.

## 7. What to do when this guide is wrong

Prefer the source: `packages/server/src/embedded/index.ts`, `apps/cli/src/commands.ts`, the starters
under `starters/`, and the guides in `docs/guides/`. File an issue on
[laikacms/laikacms](https://github.com/laikacms/laikacms/issues).
