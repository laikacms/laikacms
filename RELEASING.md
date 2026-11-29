# Releasing

All four public packages (`laikacms`, `@laikacms/server`, `@laikacms/vite-plugin`,
`@laikacms/astro`) are version-fixed via changesets and released together with `changeset publish`.
Publishing MUST go through pnpm (never `npm publish`): pnpm resolves `catalog:` dependency ranges
into the tarball, npm does not — `prepack` guards against this via
`scripts/check-no-pnpm-catalog-deps.mjs`. `changeset publish` is safe here: it detects pnpm from the
root `packageManager` field and runs `pnpm publish` per package. It also skips versions already on
npm, so re-running it (or racing CI) is harmless.

Releases are published from `main` by `.github/workflows/release.yml`, not from a laptop. Every
package then carries npm provenance: a signed statement, in a public log, that it was built from
that commit by that workflow. npmjs.com shows it on the package page, and users check it with
`npm audit signatures`.

Work lands on `develop`; promoting `develop` to `main` is what releases.

## Releasing

```sh
pnpm changeset                  # as usual, per change
pnpm run version                # bumps the versions, writes the changelogs, syncs the starters
git commit -am "chore(release): version packages to 1.3.0"
git push origin develop
git push origin develop:main    # promote: the workflow publishes
```

On `main`, the workflow first runs the checks: format, lint, typecheck, tests and the CLI tarball
smoke test (the same ones the husky hooks run), and a gitleaks scan of everything reachable from
`main`. It publishes only if they all pass. It then builds the packages and runs `pnpm release`,
which publishes every version that isn't on npm yet (a push without a version bump publishes
nothing). Last, it pushes the `<package>@<version>` tags and creates a GitHub release per published
package, with the package's changelog entry as its notes and its SBOM attached. An alpha version
becomes a prerelease.

The checks run only on `main`, to keep Actions minutes down; `develop` relies on the hooks. To run
them on another branch, start the workflow by hand on it (Actions → Release → Run workflow): it runs
the checks and skips the publish. If gitleaks flags something that isn't a secret, add its
fingerprint (printed with the finding) to `.gitleaksignore`.

## Alpha releases

Enter pre mode with `pnpm changeset pre enter alpha` before versioning. While `.changeset/pre.json`
exists, `changeset publish` publishes under the prerelease dist-tag (`alpha`, likewise `beta`/`rc`),
so `latest` keeps pointing at the last stable release. Consumers install with
`npm install laikacms@alpha`. End the cycle with `pnpm changeset pre exit` before versioning the
stable release.

## One-time setup

1. The repository has an environment `release` whose deployment branches are limited to `main`. The
   publish job runs in it, so a workflow run on any other branch cannot publish.
2. On npmjs.com, open each package (Settings → Trusted publishing) and add GitHub Actions:
   organization `laikacms`, repository `laikacms`, workflow `release.yml`, environment `release`.
   The workflow then publishes without any stored npm token.
3. Until a package has a trusted publisher, the workflow needs a token: create a granular access
   token on npmjs.com (read and write for the packages, a short expiry) and add it to the `release`
   environment as the secret `NPM_TOKEN`. Those releases get provenance too. Once every package has
   a trusted publisher, delete the secret, revoke the token, and set publishing access to require
   two-factor authentication and disallow tokens.

## Publishing from your machine

If the workflow can't run, `pnpm release` from a clean `main` checkout publishes with your own npm
credentials, under the right dist-tag. Those versions have no provenance, and once trusted
publishing disallows tokens you'd have to allow them again first. Run `pnpm changeset tag` and
`git push origin --tags` afterwards.

## Git platform packages

`@laikacms/github`, `@laikacms/gitlab`, and `@laikacms/bitbucket` are **not** part of the changeset
`fixed` group — they version independently. To publish one, select only the git platform package(s)
in `pnpm changeset` and release the same way: the workflow publishes whichever versions are not on
npm yet.

## SBOM (Software Bill of Materials)

`pnpm gen-sbom` generates a CycloneDX SBOM for each published package (`laikacms`,
`@laikacms/server`, `@laikacms/vite-plugin`, `@laikacms/astro`, `@laikacms/github`,
`@laikacms/gitlab`, `@laikacms/bitbucket`) via pnpm's built-in `pnpm sbom` command — no extra
dependency needed. Output goes to `sbom/laikacms.cdx.json`, `sbom/laikacms-server.cdx.json`,
`sbom/laikacms-vite-plugin.cdx.json`, `sbom/laikacms-astro.cdx.json`,
`sbom/laikacms-github.cdx.json`, `sbom/laikacms-gitlab.cdx.json`, and
`sbom/laikacms-bitbucket.cdx.json` (all gitignored — regenerate, don't commit). The script is
`scripts/generate-sbom.mjs`.

`pnpm release` runs it before `changeset publish`, so the release workflow generates the SBOMs and
attaches each one to its package's GitHub release. Run it by hand (`pnpm gen-sbom`) any time you
want a fresh SBOM, e.g. for a supply-chain audit.
