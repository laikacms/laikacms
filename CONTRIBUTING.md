# Contributing

**Removing code is more valuable than adding code.**

## Setup

```bash
pnpm install
pnpm build
pnpm test
```

## Local CI gate (husky hooks)

CI checks run locally via husky — there are no GitHub Actions check workflows. The OpenSSF Scorecard
and SonarQube Cloud workflows report on pushes to `main`; they gate nothing.

| Hook         | What runs                                                                                                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pre-commit` | `pnpm format:check`, `pnpm lint`                                                                                                                                                                                                                      |
| `pre-push`   | `pnpm check:effect`, `pnpm typecheck`, `pnpm check:docs`, `pnpm lint`, `pnpm test --passWithNoTests`, `pnpm build:starters` when `starters/` or `packages/` changed, `pnpm smoke:cli` when `apps/cli/` changed, trufflehog secret scan (if installed) |

Hooks are installed automatically by `pnpm install` (via the `prepare` script).

To install trufflehog for secret scanning:
https://github.com/trufflesecurity/trufflehog#installation. It is optional — the pre-push hook skips
the scan if `trufflehog` is not on `PATH`.

## Guidelines

- Use `workspace:*` for internal dependencies
- Use `catalog:` references for shared dependencies
- Follow [Conventional Commits](https://www.conventionalcommits.org/)
- Run `pnpm lint` and `pnpm format` before committing

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
