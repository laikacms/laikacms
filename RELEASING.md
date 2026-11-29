# Releasing

This repository publishes two packages to npm, each on its own version line:

| Package            | Changelog                                                      |
| ------------------ | -------------------------------------------------------------- |
| `@laikacms/server` | [packages/server/CHANGELOG.md](./packages/server/CHANGELOG.md) |
| `laikacli`         | [apps/cli/CHANGELOG.md](./apps/cli/CHANGELOG.md)               |

The starters, the docs and the website are not published. Contentia (`contentia`, `@contentia/*`)
and the Decap fork (`@laikacms/decap-cms`) are released from their own repositories.

## Versioning rules

Both packages follow [semantic versioning](https://semver.org/). Every change a user can notice gets
a changeset (`pnpm changeset`) in the pull request that makes it, and the changeset picks the bump:

- **Breaking: major** (minor while a package is on `0.x`, as `laikacli` is). A removed or renamed
  export, import path, option, CLI command or flag; a changed default; a higher minimum Node.js
  version; a move to a Contentia release that has breaking changes of its own.
- **New: minor** (patch on `0.x`). A new export, option, command or flag.
- **Fix: patch.** A fix that keeps the documented behaviour.

A breaking changeset says what to change in an app, with before and after code where that helps. Its
text becomes the changelog entry, so write it for the person upgrading.

`pnpm check:docs` checks that every import path the docs show exists in the installed versions, so a
breaking change cannot leave a README or guide pointing at a path that is gone.

`pnpm check:effect` checks that the workspace is on the same Effect release as the Contentia it
installs: the `effect` and `@effect/*` catalog ranges equal the range `contentia` declares, no
package pins Effect on its own, and the lockfile resolves one copy. It runs before every push and at
the start of `pnpm release`, which stops before publishing when it fails. When a Contentia upgrade
moves its Effect range, move the catalog entries in `pnpm-workspace.yaml` in the same change.

## Release steps

Releases are published from `main` by `.github/workflows/release.yml`, not from a laptop. Every
package then carries npm provenance: a signed statement, in a public log, that it was built from
that commit by that workflow. npmjs.com shows it on the package page, and users check it with
`npm audit signatures`.

Work lands on `develop`; promoting `develop` to `main` is what releases.

```sh
pnpm run version                # apply the changesets and sync the starters to the new versions
git commit -am "chore(release): version packages"
git push origin develop
git push origin develop:main    # promote: the workflow publishes
```

On `main`, the workflow first runs the checks: format, lint, `check:effect`, typecheck,
`check:docs`, tests and the CLI tarball smoke test (the same ones the husky hooks run), and a
gitleaks scan of everything reachable from `main`. It publishes only if they all pass. It then
builds the packages and runs `pnpm release`, which checks Effect is in sync, writes the SBOMs and
publishes every version that isn't on npm yet (a push without a version bump publishes nothing).
Last, it pushes the `<package>@<version>` tags and creates a GitHub release per published package,
e.g. `@laikacms/server@7.0.0`, with the package's changelog entry as its notes and its SBOM
attached. A prerelease version becomes a GitHub prerelease.

The checks run only on `main`, to keep Actions minutes down; `develop` relies on the hooks. To run
them on another branch, start the workflow by hand on it (Actions → Release → Run workflow): it runs
the checks and skips the publish. If gitleaks flags something that isn't a secret, add its
fingerprint (printed with the finding) to `.gitleaksignore`.

Publishing always goes through pnpm (`pnpm release` runs `changeset publish`, which runs
`pnpm publish` per package). pnpm resolves `catalog:` ranges into the tarball and npm does not; the
`prepack` guard (`scripts/check-no-pnpm-catalog-deps.mjs`) stops an npm publish that would ship
them.

## One-time setup

1. The repository has an environment `release` whose deployment branches are limited to `main`. The
   publish job runs in it, so a workflow run on any other branch cannot publish.
2. On npmjs.com, open `@laikacms/server` and `laikacli` (Settings → Trusted publishing) and add
   GitHub Actions: the repository [laikacms/laikacms](https://github.com/laikacms/laikacms)
   (organization and repository have the same name), workflow `release.yml`, environment `release`.
   The workflow then publishes without any stored npm token.
3. Until both packages have a trusted publisher, the workflow needs a token: create a granular
   access token on npmjs.com (read and write for the two packages, a short expiry) and add it to the
   `release` environment as the secret `NPM_TOKEN`. Those releases get provenance too. Afterwards,
   delete the secret, revoke the token, and set publishing access to require two-factor
   authentication and disallow tokens.

## Publishing from your machine

If the workflow can't run, publish from a clean `main` checkout with your own npm credentials. Those
versions have no provenance, and once publishing access disallows tokens you'd have to allow them
again first.

```sh
pnpm build
pnpm release              # safe to re-run: versions already on npm are skipped
pnpm changeset tag        # tag what was published, e.g. @laikacms/server@7.0.0
git push origin --tags
```

## Prereleases

To publish a version under a dist-tag instead of `latest`, enter pre mode before versioning:

```sh
pnpm changeset pre enter alpha
pnpm run version          # e.g. 7.0.0-alpha.0
```

While `.changeset/pre.json` exists, `changeset publish` uses the `alpha` dist-tag, so `latest` stays
on the last stable release. Run `pnpm changeset pre exit` before versioning the stable release.

## SBOMs

`pnpm gen-sbom` (run by `pnpm release`) writes a CycloneDX SBOM per published package to `sbom/`
(gitignored) with pnpm's built-in `pnpm sbom`. The release workflow attaches each one to its
package's GitHub release. See `scripts/generate-sbom.mjs`.
