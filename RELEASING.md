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

Publishing runs locally. GitHub Actions billing is frozen (see [AGENTS.md](./AGENTS.md)), so nothing
here publishes from CI.

```sh
pnpm run version          # apply the changesets and sync the starters to the new versions
git commit -am "chore(release): version packages"
pnpm build
pnpm release              # check Effect is in sync, write SBOMs, then publish every version that is not on npm yet
pnpm changeset tag        # tag what was published, e.g. @laikacms/server@7.0.0
git push origin develop
git push origin --tags
```

Always publish through pnpm (`pnpm release` runs `changeset publish`, which runs `pnpm publish` per
package). pnpm resolves `catalog:` ranges into the tarball and npm does not; the `prepack` guard
(`scripts/check-no-pnpm-catalog-deps.mjs`) stops an npm publish that would ship them. Re-running
`pnpm release` is safe: versions already on npm are skipped.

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
(gitignored) with pnpm's built-in `pnpm sbom`. See `scripts/generate-sbom.mjs`.
