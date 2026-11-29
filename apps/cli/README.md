# laikacli

The Laika CMS command-line interface. One npm name, two bins for the same entry point:

- **`laikacli`** — canonical; matches the package name, so `npx laikacli` / `pnpm dlx laikacli` just
  work.
- **`laika`** — short alias once the package is installed.

> Why not publish as `laika`? That npm name is taken by an unrelated (abandoned) package. Bin names,
> however, are per-package — so the short command is still ours.

Generic content tooling (a local JSON:API storage server, migrations between storage backends, the
backend driver registry) is Contentia's job: `npx @contentia/cli`.

## Install

```sh
pnpm add -D laikacli   # or npm i -D / yarn add -D
```

Then:

```sh
laika create     # wizard: starter, directory, title, CMS + its backends/widgets/locales
laika generate   # config.yaml -> typed config.gen.ts (add --watch to keep it fresh)
```

Or one-off without installing:

```sh
npx laikacli create
```

## Commands

| Command    | What it does                                                                                                     |
| ---------- | ---------------------------------------------------------------------------------------------------------------- |
| `create`   | Wizard that bootstraps a starter app and generates its `src/cms.ts` from your backend/widget/locale selection    |
| `generate` | Generate a typed TypeScript module from the CMS config file (`--input/-i`, `--output/-o`, `--watch/-w`, `--cms`) |

Run `laika <command> --help` for the full flag reference.

### `create` — the wizard

`laika create` is the supported way to start a Laika CMS app — always go through it rather than
copying a starter folder. On a terminal it walks through every choice: the starter template, target
directory, site title, package manager, and — because every starter boots the **bare, non-laika
Decap app** (`@laikacms/decap-cms/laika-app/bare`) with nothing pre-registered — which CMS
**backends**, **widgets**, and extra admin UI **locales** to install. The selection is written to
the generated app's `src/cms.ts`; re-run the wizard or edit that file to change it later.

Each prompt can be pre-answered with a flag, which also makes the command scriptable:

```sh
laika create --starter starter-hono-blog --name my-blog --directory ./my-blog \
  --title "My Blog" --package-manager npm \
  --backends laika --widgets string,datetime,richtext --locales nl,de
laika create --yes   # accept all defaults, no prompts (also the no-TTY behavior)
laika create --skip-install  # scaffold the app without running pnpm install
```

| Flag                 | Description                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------- |
| `--directory` / `-d` | Target directory (default: `./my-laika-app`; wizard asks)                                   |
| `--starter`          | Starter template to use (default: first in list; wizard asks when >1 exists)                |
| `--name`             | `package.json` `name` field (default: directory name)                                       |
| `--title`            | Site title written to the starter (default: `My Blog`; wizard asks)                         |
| `--package-manager`  | `pnpm` / `npm` / `yarn` / `bun` (default: `pnpm`; wizard asks)                              |
| `--skip-install`     | Scaffold the app without installing dependencies                                            |
| `--cms`              | CMS adapter to use (default: `decap`; wizard skips while only one exists)                   |
| `--backends`         | Comma-separated backends to register (wizard asks; adapter-specific)                        |
| `--widgets`          | Comma-separated widgets to register (wizard asks; adapter-specific)                         |
| `--locales`          | Comma-separated extra admin UI locales (`en` is built in; wizard asks)                      |
| `--yes` / `-y`       | Accept all defaults and skip wizard prompts (also activated when stdin/stdout is not a TTY) |

### Which CMS

The admin UI is a plug-in choice, selected with `--cms`. Decap is the only one today, so the wizard
skips the question and uses it — the same way it skips the starter question while one starter is
enabled. Each CMS owns its own catalogs, so `--backends`, `--widgets`, and `--locales` are always
read against the selected CMS, and `laika generate` reads that CMS's config format.

Adding one means writing a sibling of `src/cms/decap.ts` that implements `CmsAdapter`
(`src/cms/types.ts`) and listing it in `src/cms/registry.ts`; nothing outside that folder knows what
a Decap import looks like.

### `generate` — config codegen

Reads the CMS config file (Decap's `config.yaml` by default) and writes a typed TypeScript module
that exposes the config as an `as const` value with inferred literal types.

```sh
laika generate              # auto-discover config.yaml, write config.gen.ts next to it
laika generate --watch      # regenerate on every save
laika generate -i src/config.yaml -o src/config.gen.ts
```

| Flag       | Alias | Description                                                                                             |
| ---------- | ----- | ------------------------------------------------------------------------------------------------------- |
| `--input`  | `-i`  | Path to the CMS config file (default: auto-discover `./config.{yml,yaml}` or `./src/config.{yml,yaml}`) |
| `--output` | `-o`  | Path to the generated `.ts` (default: `config.gen.ts` next to the input file)                           |
| `--watch`  | `-w`  | Regenerate whenever the input file changes                                                              |
| `--cms`    | —     | CMS whose config format to read (default: `decap`)                                                      |

## Programmatic API

Everything the CLI does is also exported from the package root (`bootstrapApplication`,
`generateConfig`, the CMS adapter registry, and the `make*Command` factories for embedding the
subcommands in another Effect CLI):

```ts
import { bootstrapApplication } from 'laikacli';
```
