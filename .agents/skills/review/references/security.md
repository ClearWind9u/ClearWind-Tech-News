# Security checklist

## Threat model first (5 minutes)
- Trust boundaries: requests, uploads, webhooks, third-party APIs, queues, LLM output, files written by other processes.
- Assets: credentials, PII, payment data, admin actions, money movement.
- STRIDE per boundary: Spoofing, Tampering, Repudiation, Info disclosure, DoS, Elevation of privilege.
- Write abuse cases next to use cases.

## Secrets
- No secrets in code, tests, logs or commits: `git diff --cached -i -G'password|secret|api_key|token' --name-only` (prints file names only).
- `.gitignore` covers `.env*`, `*.pem`, `*.key`; `.env.example` has placeholders only.

## Authentication
- Passwords: argon2id / scrypt / bcrypt (cost ≥ 12). Never reversible encryption.
- Session cookies `HttpOnly; Secure; SameSite=Lax` (Strict for admin); expiry set; rotate on login.
- Rate-limit login, signup, reset (e.g. ≤10 / 15 min per account+IP); generic error messages (no user enumeration).
- Reset tokens: random ≥128 bits, single-use, ≤1h, stored hashed.
- JWT: verify signature, `exp`, `iss`, `aud`; reject `alg: none`; short-lived access + rotating refresh.

## Authorization
- Check on **every** endpoint and every resource access (ownership/tenant/role) — server-side, never trust client flags.
- IDOR test: can user A read/modify user B's resource by changing an ID?
- Admin endpoints require admin role; API keys scoped to least privilege.

## Input & output
- Validate at the boundary with a schema (zod / pydantic / class-validator): types, allowlists, length, range, format.
- SQL/NoSQL: parameterized queries / ORM bindings only; never string-concatenate. Watch Mongo operator injection (`{"$gt": ""}`).
- Shell: avoid; if unavoidable, argument arrays, never interpolated strings.
- Paths: resolve (incl. symlinks) then check against an allowlisted root before read/write/delete.
- HTML: framework auto-escaping; no `innerHTML`/`dangerouslySetInnerHTML` with user data; sanitize rich text with a vetted library.
- Redirects: allowlist targets. Server-side fetch of user URLs: allowlist hosts, block private/link-local IPs (SSRF).
- Uploads: size limit, type by content (magic bytes), random stored name, served from a separate origin or with `Content-Disposition`.
- Deserialization: never `pickle`/`eval`/YAML `load` on untrusted data.

## Transport & headers
HTTPS only + HSTS · CSP (no `unsafe-inline` where possible) · `X-Content-Type-Options: nosniff` · `frame-ancestors`/`X-Frame-Options` · CORS restricted to known origins (never `*` with credentials) · CSRF protection for cookie-authenticated state changes.

## Data protection
- Exclude sensitive fields from API responses and logs (password hashes, tokens, full card numbers).
- Encrypt sensitive data at rest where required; backups encrypted.
- Errors to clients are generic; details go to server logs with a correlation ID.

## Dependencies
`npm audit` / `pip-audit` / `osv-scanner` clean of high/critical; lockfile committed; no unmaintained packages for security-critical code.

## AI / LLM features
- Model output is untrusted: never into `eval`, SQL, shell, `innerHTML`, file paths.
- System prompt is not a security boundary — enforce permissions in code.
- No secrets or other tenants' data in context. Scope tool permissions; confirm destructive actions. Set token/rate/recursion limits.

## OWASP Top 10 (2021) map
A01 Broken access control · A02 Crypto failures · A03 Injection · A04 Insecure design · A05 Misconfiguration · A06 Vulnerable components · A07 Auth failures · A08 Integrity failures (unsigned updates, deserialization) · A09 Logging/monitoring failures · A10 SSRF.

## Severity
Critical: exploitable now, data/money/auth impact → block. High: exploitable with conditions → fix before release. Medium: defense-in-depth gap → fix soon. Low: hardening.
