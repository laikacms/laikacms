---
'@laikacms/server': major
---

`@laikacms/server` now holds only the Laika CMS pieces: `@laikacms/server/embedded` and
`@laikacms/server/ai`. The generic API and login servers moved to
[Contentia](https://contentia.dev/), the content API that `laikacms` was renamed to.

| Removed or renamed                                         | Use instead                                            |
| ---------------------------------------------------------- | ------------------------------------------------------ |
| `@laikacms/server/api` (`laikaApi`)                        | Contentia's API server (`contentiaApi`)                |
| `@laikacms/server/oauth2` (`laikaOauth2`) and its `i18n/*` | Contentia's OAuth 2.0 login server (`contentiaOauth2`) |
| the `LaikaApi` type from `@laikacms/server/embedded`       | `ContentiaApi`, from the same import                   |
| `laikacms/*` imports next to this package                  | the same subpath on `contentia/*`                      |

`createEmbeddedLaika()` takes the same options as before. The `documents`, `storage` and `assets`
repositories on the object it returns are Contentia repositories.

It depends on `contentia` `^0.1.0-alpha.2`, where the API and login servers are subpaths of the core
package (`contentia/server/api`, `contentia/server/oauth2`) and repository results are awaited
directly: `await laika.documents.getDocument(key)` and `.collect()` on a listing replace `runTask`
and `collectStream`.
