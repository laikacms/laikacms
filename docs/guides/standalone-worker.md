# Standalone Worker (BYO storage)

This is the primary integration path. Wire the pieces by hand: pick a
[`StorageRepository`](https://contentia.dev/docs/reference/api/contentia/storage/classes/StorageRepository),
wrap it in the Catalog document/asset repos, and expose them through `contentiaApi(...)`. The
resulting `api.fetch` is a Web-standard `(Request) => Promise<Response>` handler you mount on a
catch-all route.

```ts
import { contentiaApi } from '@contentia/server/api';
import { CatalogAssetsRepository } from 'contentia/assets-catalog';
import { DecapCatalogProvider } from 'contentia/catalog-decap';
import { CatalogDocumentsRepository } from 'contentia/documents-catalog';
import { R2StorageRepository } from 'contentia/storage-r2';
import { Hono } from 'hono';
// …serializers…

const app = new Hono<{ Bindings: Env }>();

app.all('/api/decap/*', async c => {
  const storage = new R2StorageRepository(/* … */);
  const settings = new DecapCatalogProvider({ storage, configKey: 'config' });
  const api = contentiaApi({
    documents: new CatalogDocumentsRepository(storage, settings),
    storage,
    assets: new CatalogAssetsRepository(storage, settings),
    basePath: '/api/decap',
    authenticateAccessToken: yourValidator,
    authorize: () => true,
  });
  return api.fetch(c.req.raw);
});
```

Swap
[`R2StorageRepository`](https://contentia.dev/docs/reference/api/contentia/storage/r2/classes/R2StorageRepository)
for any other `StorageRepository` implementation to change where content lives:

| Subpath                     | Class                                                                                                                              | Where                           |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `contentia/storage-fs`      | [`FileSystemStorageRepository`](https://contentia.dev/docs/reference/api/contentia/storage/fs/classes/FileSystemStorageRepository) | Node.js local disk              |
| `contentia/storage-r2`      | `R2StorageRepository`                                                                                                              | Cloudflare R2                   |
| `contentia/storage-s3`      | S3 shim → `R2StorageRepository`                                                                                                    | AWS S3 / MinIO / B2 / DO Spaces |
| `contentia/storage-drizzle` | [`DrizzleStorageRepository`](https://contentia.dev/docs/reference/api/contentia/storage/drizzle/classes/DrizzleStorageRepository)  | Any SQL DB via Drizzle ORM      |
| `contentia/storage-webdav`  | [`WebDavStorageRepository`](https://contentia.dev/docs/reference/api/contentia/storage/webdav/classes/WebDavStorageRepository)     | Any RFC 4918 WebDAV server      |

> `FileSystemStorageRepository` requires `node:fs` and a writable local filesystem, so it runs on
> **Node.js** and **Deno 2** (which supports `node:` built-ins) but not on edge runtimes (Cloudflare
> Workers, Deno Deploy, Vercel Edge, …). On the edge, use an edge-compatible storage repo such as
> `R2StorageRepository`.

`api.fetch` is the catch-all handler. To call content directly from server-side render code (and
bypass the authenticated HTTP API), use the `documents` / `assets` / `storage` repos you
constructed.

### Seeding the server-side Decap config

[`DecapCatalogProvider`](https://contentia.dev/docs/reference/api/contentia/catalog-decap/classes/DecapCatalogProvider)
reads your Decap config object from storage on **every** content request — it uses the `collections`
array to resolve collection → folder mappings, field schemas, and media paths. Before any document
or asset operation will succeed, seed that config into storage once (e.g. in a setup script, a
one-time migration, or a first-boot handler):

```ts
import { runTask } from 'contentia/compat';

await runTask(
  storage.createOrUpdateObject({
    key: 'config', // must match the `configKey` option you passed to DecapCatalogProvider
    content: {
      collections: [
        {
          name: 'posts', // Decap collection name — also used as the storage folder path
          label: 'Posts',
          folder: 'posts', // folder inside your storage where documents live
          create: true,
          fields: [
            { name: 'title', widget: 'string' },
            { name: 'body', widget: 'richtext' },
          ],
        },
        // …more folder collections…
      ],
      media_folder: 'uploads', // storage folder where uploaded assets are written
      public_folder: '/uploads', // URL prefix embedded in content when Decap references an asset
    },
  }),
);
```

**Serializer requirement.** The config object is structured data. Your storage instance must
register a serializer that round-trips arbitrary objects —
[`yamlSerializer`](https://contentia.dev/docs/reference/api/contentia/serializers/yaml/variables/yamlSerializer),
[`jsonSerializer`](https://contentia.dev/docs/reference/api/contentia/serializers/json/variables/jsonSerializer),
or
[`markdownSerializer`](https://contentia.dev/docs/reference/api/contentia/serializers/markdown/variables/markdownSerializer)
all work. Do **not** use
[`rawSerializer`](https://contentia.dev/docs/reference/api/contentia/serializers/raw/variables/rawSerializer):
it stores only a plain `body` string and discards all other fields, so seeding with it silently
writes an empty config and every content request still fails.

**Server config vs. browser config.** There are two separate copies of your Decap config:

| Copy                 | Where                                 | Used by                                                                            |
| -------------------- | ------------------------------------- | ---------------------------------------------------------------------------------- |
| **Storage (server)** | Object stored under `configKey`       | `DecapCatalogProvider` on every request — maps collection names to storage folders |
| **Browser**          | Passed to `CMS.init({ config: {…} })` | Decap CMS React app — controls which collections appear and how fields render      |

Both copies must describe the same collections. The recommended pattern is to keep a single
`decapConfig` constant and share it:

```ts
// shared/decap-config.ts — one source of truth for both sides
export const decapConfig = {
  backend: {
    name: 'laika',
    base_url: 'http://localhost:3000', // URL where your LaikaCMS API runs; required for the browser
    api_root: '/api/decap',
  },
  media_folder: 'uploads',
  public_folder: '/uploads',
  collections: [
    {
      name: 'posts',
      label: 'Posts',
      folder: 'posts',
      create: true,
      fields: [{ name: 'title', widget: 'string' }, { name: 'body', widget: 'richtext' }],
    },
  ],
};
```

Seed it server-side once:

```ts
import { runTask } from 'contentia/compat';
import { decapConfig } from './shared/decap-config.js';

await runTask(storage.createOrUpdateObject({ key: 'config', content: decapConfig }));
```

Pass it to the browser:

```ts
window.CMS.init({ config: decapConfig });
```

> **Skipping this step** is the most common reason a Standalone Worker deployment returns
> `404 "The file at config does not exist"` on every content request. The storage is simply empty —
> seed the config object once and all content operations immediately work.

### WebDAV storage

`WebDavStorageRepository` works with Nextcloud, ownCloud, Apache `mod_dav`, nginx-dav, rclone, and
any other RFC 4918 server. Only a URL (and optionally Basic auth) is needed. Construct it like any
other `StorageRepository` and pass it to `contentiaApi(...)`:

```ts
import { contentiaApi } from '@contentia/server/api';
import { CatalogAssetsRepository } from 'contentia/assets-catalog';
import { DecapCatalogProvider } from 'contentia/catalog-decap';
import { CatalogDocumentsRepository } from 'contentia/documents-catalog';
import { jsonSerializer } from 'contentia/storage-serializers-json';
import { markdownSerializer } from 'contentia/storage-serializers-markdown';
import { rawSerializer } from 'contentia/storage-serializers-raw';
import { yamlSerializer } from 'contentia/storage-serializers-yaml';
import { WebDavStorageRepository } from 'contentia/storage-webdav';

const storage = new WebDavStorageRepository(
  {
    baseUrl: process.env.WEBDAV_URL, // https://cloud.example.com/remote.php/dav/files/alice
    auth: { username: 'alice', password: '…' }, // omit for anonymous / token auth
  },
  { md: markdownSerializer, yml: yamlSerializer, json: jsonSerializer, raw: rawSerializer },
  'md', // default extension for new documents
);

const settings = new DecapCatalogProvider({ storage, configKey: 'config' });
const api = contentiaApi({
  documents: new CatalogDocumentsRepository(storage, settings),
  storage,
  assets: new CatalogAssetsRepository(storage, settings),
  basePath: '/api/decap',
  authenticateAccessToken: yourValidator,
  authorize: () => true,
});

export const laika = api;
```

The `starter-webdav-blog` example (a complete WebDAV setup including an embedded local-dev WebDAV
server) was moved out of this monorepo in June 2026.
