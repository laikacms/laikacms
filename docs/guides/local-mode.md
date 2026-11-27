# Local Mode Dev Editing

Local mode lets the Decap admin read and write content against a real Contentia JSON:API mounted
directly on the Vite dev server — no separate API process, no cloud account, no credentials. It is
the fastest path from `vite dev` to a live edit in the Decap UI.

The mode has two parts:

1. **`localApi` plugin option** — the Vite plugin mounts Contentia's JSON:API under `/__contentia`
   while `vite dev` is running.
2. **`resolveContentiaBackend`** — the Decap backend helper selects the local API in dev and the
   real remote backend in production, with no manual switching.

---

## Prerequisites

You need `@contentia/vite-plugin`, the `@laikacms/decap-cms` fork, and `@contentia/decap` (for
`resolveContentiaBackend` and `createContentiaBackend`). The
[FileSystem + Decap quickstart](./quickstart-fs) covers both installs in full.

---

## 1. Enable local mode in the Vite plugin

Add `localApi: true` to the plugin in `vite.config.ts`:

```ts
// vite.config.ts
import { contentia } from '@contentia/vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [contentia({ dir: 'content', localApi: true })],
});
```

With `localApi: true`, the plugin mounts these routes on the Vite dev server:

| Route                    | Purpose                                                  |
| ------------------------ | -------------------------------------------------------- |
| `/__contentia/storage`   | Storage repository JSON:API                              |
| `/__contentia/documents` | Documents repository JSON:API                            |
| `/__contentia/assets`    | Assets repository JSON:API (media uploads land locally)  |
| `/__contentia/session`   | Stub identity responder for the Decap backend login flow |

These are unauthenticated by design and only ever reachable through the running dev server — nothing
in the `build` phase or `configurePreviewServer` mounts them, so a production build has no route to
them by construction.

> **Non-loopback warning:** if you start the dev server with `--host`, the plugin logs a warning
> that the unauthenticated API is reachable from the network. The API is still mounted — exposure is
> your explicit choice.

To change the base path, pass an options object instead:

```ts
contentia({ dir: 'content', localApi: { basePath: '/__content-api' } });
```

---

## 2. Wire `resolveContentiaBackend` in the admin entry

`resolveContentiaBackend` is exported from `@contentia/decap`. It selects the **local** backend when
the dev flag is truthy and the **remote** backend otherwise, failing safe to remote whenever
`import.meta.env.DEV` is not set.

`resolveContentiaBackend` returns a plain Decap `backend:` config block, not a backend class — pass
it as the `backend` field of the config handed to `init`:

```ts
// admin/index.ts
import { resolveContentiaBackend } from '@contentia/decap';
import { init } from '@laikacms/decap-cms/laika-app/bare';

init({
  config: {
    // In `vite dev`: local config → targets /__contentia with a dummy dev token
    // (DevAuthenticationPage logs in automatically, no OAuth prompt).
    // In a production build: `remote` is returned unchanged → the full OAuth2 flow.
    backend: resolveContentiaBackend({
      // Optional — omit to use the defaults (basePath '/__contentia', devToken 'contentia-local-dev').
      // basePath must match the plugin's `localApi.basePath`.
      local: { basePath: '/__contentia' },
      remote: {
        name: 'contentia',
        base_url: 'https://api.example.com',
        api_root: '/api',
      },
    }),
    // ...rest of your config.yml equivalent (collections, media_folder, …)
  },
});
```

`remote` is the same `backend:` block you would otherwise write in `config.yml` for the Contentia
backend (see [Authentication](./auth) for the full production OAuth2 setup, e.g. `app_id`).

### Vite-bundled admin is required

`resolveContentiaBackend` reads `import.meta.env.DEV`, which is only injected by the Vite bundler.
The admin entry file must be a TypeScript (or JavaScript) file compiled by esbuild/Vite — a static
`config.yml` backend declaration will never see `import.meta.env.DEV` and will fail safe to the
remote backend even in dev.

**This means local mode only engages when the admin is built from a TypeScript entry.**

> See [Serving the Admin Shell](./admin-shell) for the esbuild compile step that produces
> `admin/bundle.js` from `admin/index.ts`.

---

## 3. Run locally

```bash
# Start the Vite dev server (mounts /__contentia endpoints)
npx vite dev
```

Open the admin at the URL Vite prints (e.g. `http://localhost:5173`). The Decap admin logs in
automatically without an OAuth prompt — `DevAuthenticationPage` handles the local session — and
every save goes to the local repository.

> **Same-origin:** when the admin is served through `vite dev` at the same origin as the API, no
> CORS configuration is needed. If you serve the admin separately (e.g. on a different port), add a
> `cors` option to your `contentiaApi` call as shown in the quickstart.

---

## How it works

```
vite dev
├── contentia: imports — inlined at build time from the filesystem repository
└── /__contentia/* — live JSON:API (storage + documents + assets + session)
       ↑
       admin/index.ts → resolveContentiaBackend → local backend (DevAuthenticationPage)
                                              reads import.meta.env.DEV = true
```

Production build skips the `localApi` mount entirely; `resolveContentiaBackend` receives
`import.meta.env.DEV = false` and selects the remote backend. No code change needed between dev and
production.

---

## See also

- [Vite plugin reference](https://contentia.dev/guides/vite) — full `localApi` option docs and
  `mountLocalApi` for custom dev servers
- [FileSystem + Decap quickstart](./quickstart-fs) — end-to-end setup without local mode
- [Serving the Admin Shell](./admin-shell) — esbuild compile step
- [Authentication](./auth) — production OAuth2 setup for the `remote` backend
