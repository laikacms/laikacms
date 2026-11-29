---
'laikacli': minor
---

`laikacli` now only does the Laika CMS jobs: `laika create` and `laika generate`. The generic
content tooling moved to Contentia's CLI, `npx @contentia/cli`.

| Before                      | Now                             |
| --------------------------- | ------------------------------- |
| `laika local generate`      | `laika generate` (same flags)   |
| `laika local serve`         | `contentia local serve`         |
| `laika local migrate`       | `contentia local migrate`       |
| `laika local list-backends` | `contentia local list-backends` |

`laika create` now wires the admin to Contentia's own Decap backend. The default backend choice is
`contentia` (was `laika`), and the generated `src/cms.ts` imports `createContentiaBackend` from
`@contentia/decap` and registers the JSON entry codec that backend needs, so a freshly scaffolded
app can save entries. Pass `--backends contentia` where a script passed `--backends laika`.
