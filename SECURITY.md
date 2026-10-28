# Security

## Reporting Vulnerabilities

Email [security@laikacms.com](mailto:security@laikacms.com). Do not use public issues.

## Scope

This repository ships `@laikacms/server` (`embedded`, `ai`), `laikacli` and the starters. The
security-relevant building blocks they rely on are Contentia's and are reported to Contentia:

- `@contentia/server/oauth2`: the OAuth 2.0 authorization server (PKCE, passkeys, TOTP, email).
- `contentia/crypto`: Argon2id password hashing, constant-time comparison, secure random.
- `contentia/file-sanitizer` and `contentia/sanitizer`: upload and HTML sanitization.

See
[contentia-dev/contentia/SECURITY.md](https://github.com/contentia-dev/contentia/blob/develop/SECURITY.md).

### `@laikacms/server/embedded`

> [!WARNING] `auth: { mode: 'dev' }` accepts a single shared bearer token. It is for local
> development only. Use `mode: 'token'` with a real `authenticate` callback before exposing the
> backend to a network.

## Deployment

- Run API and frontend in separate runtimes
- Use HTTPS only
- Store secrets in environment variables
- Enable rate limiting
