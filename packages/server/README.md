# @laikacms/server

The Laika CMS server pieces that sit on top of [`@contentia/server`](https://contentia.dev/docs/):
an all-in-one embedded Decap backend for Node.js, and the chat/session endpoints behind the Decap
editor's AI assistant. Both are thin and opinionated; the generic JSON:API router and the OAuth 2.0
server they build on are Contentia's (`@contentia/server/api`, `@contentia/server/oauth2`).

```bash
pnpm add @laikacms/server contentia @contentia/server
```

## Exports

| Export                      | Purpose                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------- |
| `@laikacms/server/embedded` | Quick-start all-in-one Node.js backend: filesystem storage + config seeding (see below) |
| `@laikacms/server/ai`       | AI chat + session endpoints for the Decap CMS assistant (optional `ai` peer)            |

The admin-side counterpart, `createLaikaBackend()`, lives in the fork:
[`@laikacms/decap-cms/backends/laika`](https://www.npmjs.com/package/@laikacms/decap-cms).

### `embedded` — quick-start Node.js backend

`createEmbeddedLaika()` wires a complete filesystem-backed Decap CMS backend from one options
object. It is Node.js-only — for edge runtimes (Cloudflare Workers, Deno Deploy) use `contentiaApi`
from `@contentia/server/api` directly.

```ts
import { resolve } from 'node:path';
import { createEmbeddedLaika } from '@laikacms/server/embedded';

// Development: any request with Authorization: Bearer dev-local-laika-token is accepted.
// Override the token with `devToken` if the default clashes with another service.
export const laika = createEmbeddedLaika({
  contentDir: resolve(process.cwd(), 'content'),
  basePath: '/api/decap',
  auth: { mode: 'dev', devToken: 'my-local-token' }, // devToken is optional; defaults to DEFAULT_DEV_TOKEN
  decapConfig: {
    backend: { name: 'laika', api_root: '/api/decap' },
    media_folder: 'public/uploads',
    public_folder: '/uploads',
    collections: [...],
  },
});

// Await before starting the server so laika.documents.* is safe on first boot.
await laika.ensureReady();
```

For production, switch to `mode: 'token'` and provide an `authenticate` callback — the callback
receives the raw Bearer token and must return a `User` or throw to reject:

```ts
export const laika = createEmbeddedLaika({
  contentDir: resolve(process.cwd(), 'content'),
  basePath: '/api/decap',
  auth: {
    mode: 'token',
    authenticate: async token => {
      const session = await db.sessions.findByToken(token);
      if (!session) throw new Error('Unauthorized');
      return { id: session.userId, email: session.email };
    },
  },
  decapConfig: { ... },
});
```

`laika.fetch` handles all `/api/decap/*` requests. `laika.documents` / `laika.storage` /
`laika.assets` expose the repositories for SSR route handlers that read/write content directly. Call
`await laika.ensureReady()` before your server starts accepting requests — on first boot it seeds
`config.yml`, and any direct `laika.documents` access that races that write will see a missing
config.

The `User` type, the `authorize` gate, CORS and advisory entry locking are all
`@contentia/server/api` features; see its
[reference](https://contentia.dev/docs/reference/api/server/api/).

### `ai` — the editor assistant

See [`src/ai/README.md`](./src/ai/README.md) and the
[AI assistant guide](https://laikacms.com/docs/guides/ai-assistant).
