# Serving the Decap admin shell

The admin UI requires a compiled browser bundle — compile the Contentia backend (`@contentia/decap`)
and Decap CMS together with esbuild, then serve the resulting files as static assets.

> **Why not esm.sh / import maps?** esm.sh re-bundles packages on the fly but does not fully resolve
> deep `export *` barrel chains. The `@contentia/decap` backend depends on symbols re-exported
> through several barrel layers (e.g.
> [`DocumentsCompatibilityDate`](https://contentia.dev/reference/api/contentia/documents/type-aliases/DocumentsCompatibilityDate))
> that esm.sh's bundler drops, so the admin silently fails to load. esbuild resolves all transitive
> imports at build time and produces a self-contained bundle with no runtime CDN dependency.

### Install build dependencies

```bash
npm install @laikacms/decap-cms @contentia/decap@alpha @emotion/react @emotion/styled esbuild --save-dev
```

`@laikacms/decap-cms` (4.2 or later) is the scoped Decap CMS fork that provides the
`@laikacms/decap-cms/lib/backend` and `/lib/util` subpaths `@contentia/decap` builds on. Without it
the esbuild step will fail with "Could not resolve" errors. `@emotion/react` and `@emotion/styled`
are required (non-optional) peer dependencies of `@laikacms/decap-cms` — the admin shell is styled
with Emotion.

### Create the admin entry point

Boot the bare app, `@laikacms/decap-cms/laika-app/bare`. It registers nothing by itself and mounts
only when you call `init()`, so the bundle holds just the backend, codecs and widgets you register.
All curated starters use it, and `npx laikacli create` generates this file from a list of widgets.

```typescript
// admin/index.ts
import { createContentiaBackend } from '@contentia/decap';
import { jsonEntryCodec } from '@laikacms/decap-cms/entry-codecs/json';
import { CMS, init } from '@laikacms/decap-cms/laika-app/bare';
import en from '@laikacms/decap-cms/locales/en';
import DecapCmsWidgetString from '@laikacms/decap-cms/widgets/string';

CMS.registerLocale('en', en);
CMS.registerBackend('contentia', createContentiaBackend());
// Collections are stored as JSON; without the codec, saving an entry is blocked.
CMS.registerEntryCodec(jsonEntryCodec);
CMS.registerWidget(DecapCmsWidgetString.Widget());
// register only the widgets your collections actually use

init({
  config: {
    // The complete config is inline; do not also fetch admin/config.yml.
    load_config_file: false,
    backend: {
      name: 'contentia',
      base_url: 'http://localhost:3000', // URL where your Contentia API is running; required
      api_root: '/api/decap',
      dev_token: 'dev-secret-change-me', // dev-only: bypasses OAuth2; remove for production
    },
    media_folder: 'uploads',
    public_folder: '/uploads',
    collections: [
      // same collections array as your server-side decapConfig
    ],
  },
});
```

> **Not the root import.** `@laikacms/decap-cms` (the package root) pre-registers every widget and
> mounts the admin as soon as it is imported. Calling `init()` after it mounts a second time, which
> crashes the page, and the bundle needs the map widget's `ol` peer to build.

> **`base_url` is required.** Without it, Decap cannot locate the Contentia API and the admin shows
> "Missing required configuration: base_url and app_id are required". Set it to the origin where
> your
> [`contentiaApi`](https://contentia.dev/reference/api/contentia/server/api/functions/contentiaApi)
> handler runs (e.g. `http://localhost:3000` locally, your public URL in production).
>
> **`dev_token`** lets the Decap admin authenticate without a full OAuth2 flow during development —
> any non-empty string works as long as your `authenticateAccessToken` callback accepts it. Remove
> this field before deploying to production and wire a real OAuth2 / JWT validator instead (see
> [Production auth with `decap-oauth2`](./auth#production-auth-with-decap-oauth2) below).
>
> Alternatively, call `init()` without `config:` and place the backend settings in
> `admin/config.yml` next to `index.html`. Reading a YAML config needs the YAML codec registered too
> (`yamlEntryCodec` from `@laikacms/decap-cms/entry-codecs/yaml`). See
> [quickstart-fs-decap](./quickstart-fs) for a complete `config.yml` example.

### Create the HTML shell

```html
<!-- admin/index.html -->
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Admin</title>
  </head>
  <body>
    <!-- esbuild compiles admin/index.ts → admin/bundle.js -->
    <script src="bundle.js" type="module"></script>
  </body>
</html>
```

### Build and serve

```bash
# Build the bundle (re-run after editing admin/index.ts)
npx esbuild admin/index.ts --bundle --outfile=admin/bundle.js --format=esm --platform=browser

# Terminal 1 — Contentia API (with CORS if admin runs on a different port)
npm start

# Terminal 2 — admin UI
npx serve admin/ -l 5000
```

Open `http://localhost:5000` to access the Decap CMS admin.

> **CORS:** when the admin (`npx serve -l 5000`) and the API (`:3000`) are on different origins, add
> `cors: { origins: ['http://localhost:5000'] }` to your `contentiaApi(...)` call. Without it the
> browser blocks every request with a CORS error. In production, serve the admin and API from the
> same origin to avoid the need for CORS. See [quickstart-fs-decap](./quickstart-fs) for a complete
> working example.

For a framework server (Hono, Express, Astro, etc.), serve the `admin/` directory as static files
and mount it before any catch-all API handler:

```ts
// Hono + @hono/node-server
import { serveStatic } from '@hono/node-server/serve-static';
app.use('/admin/*', serveStatic({ root: './admin' }));

// Express
import express from 'express';
app.use('/admin', express.static('admin'));

// Then mount the API catch-all after
app.all('/api/decap/*', c => api.fetch(c.req.raw));
```

For full control (custom widgets, the Decap React tree) you can instead render a React island:

```ts
// src/components/DecapAdmin.tsx (a React island)
import { createContentiaBackend } from '@contentia/decap';
import { App } from '@laikacms/decap-cms/app';
import DecapCmsCore, { DecapCmsProvider } from '@laikacms/decap-cms/core';
import DEFAULT_WIDGET_STRING from '@laikacms/decap-cms/widgets/string';
// …other widgets…

import { decapConfig } from '~/lib/decap-config.ts';

DecapCmsCore.registerBackend('contentia', createContentiaBackend());
DecapCmsCore.registerWidget(DEFAULT_WIDGET_STRING);
// …etc…

export default function DecapAdmin() {
  const cfg = {
    ...decapConfig,
    backend: {
      ...decapConfig.backend,
      base_url: window.location.origin,
    },
  };
  return (
    <DecapCmsProvider config={cfg}>
      <App />
    </DecapCmsProvider>
  );
}
```

The `authenticateAccessToken` validator you pass to `contentiaApi(...)` decides who may call the
API. For local development you can accept a pre-shared token; for production, validate a real
session/JWT (or front the whole thing with the `decap-oauth2` server below).
