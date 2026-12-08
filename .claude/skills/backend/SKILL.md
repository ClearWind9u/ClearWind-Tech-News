---
name: backend
description: Designs and builds robust, fast, secure backends — API contracts, validation, error semantics, data models, migrations, queries, auth, idempotency, observability. Use for REST/GraphQL endpoints, services, database schema or query work, background jobs, integrations, or backend performance and reliability issues.
---

# Backend — contract first, validate at the edge, measure before optimizing

## 1. Contract first
Define the interface before the implementation: request/response types, status codes, error shape, auth requirement, pagination, idempotency. Types/schemas are the documentation (OpenAPI, zod, pydantic). Every observable behavior becomes a commitment (Hyrum's Law): expose deliberately, never leak internals (DB ids/columns, stack traces).

## 2. REST conventions (follow the project's existing ones first)
| Item | Default |
|---|---|
| Resources | plural nouns, no verbs: `GET /api/tasks`, `POST /api/tasks`, `GET /api/tasks/{id}` |
| Partial update | `PATCH` (PUT only for full replace) |
| Fields | consistent casing (camelCase JSON unless project differs); booleans `is/has/can`; timestamps ISO-8601 UTC |
| Lists | always paginated: `?limit=&cursor=` (keyset) → `{ data, nextCursor }`; sort/filter via allowlisted params |
| Status | 200/201/204 · 400 validation · 401 unauthenticated · 403 forbidden · 404 · 409 conflict · 422 semantic · 429 rate limit · 5xx never for client errors |
| Errors | one shape everywhere: `{ "error": { "code": "TASK_NOT_FOUND", "message": "...", "details": [...] } }`; message safe for clients |
| Change | additive only (new optional fields/endpoints); breaking change → new version + deprecation path |

## 3. Request pipeline
`authenticate → validate (schema, at boundary) → authorize (owner/role/tenant) → business logic → persist (transaction) → map to response DTO → log`
- Keep handlers thin; business logic in services/use-cases that don't know about HTTP; data access behind a repository/ORM layer. Don't add layers the project doesn't already use unless the spec requires.
- Input DTO ≠ output DTO ≠ DB model; never return ORM entities directly (leaks password hashes, internal fields).
- Fail loudly and specifically; map domain errors to HTTP in one place (error middleware). Never swallow exceptions.

## 4. Data
- Schema: constraints in the DB (NOT NULL, UNIQUE, FK, CHECK) — the app is not the only writer. Index every FK and every hot `WHERE/ORDER BY`.
- Migrations: versioned, forward-only in shared envs, reversible when possible; expand → migrate data → contract for zero-downtime changes; never edit an applied migration.
- Money as integer minor units or DECIMAL — never float. Time stored UTC.
- Multi-step writes in one transaction; no external calls inside it. Concurrency: unique constraints / optimistic version column / `SELECT … FOR UPDATE` for check-then-write.
- Soft vs hard delete decided explicitly; PII minimized.

## 5. Reliability
- **Idempotency:** POSTs with side effects (payments, orders, emails) accept an `Idempotency-Key`, store key → result, replay the stored result on retry; consumers of queues assume at-least-once delivery.
- **Timeouts** on every outbound call; retries only for idempotent operations, exponential backoff + jitter; circuit breaker for flaky dependencies.
- Slow/side-effect work → background job with retry + dead-letter.
- Rate limit public and auth endpoints. Graceful shutdown (drain requests, close pools).
- Config via env, validated at startup (fail fast on missing vars).

## 6. Observability
- Structured JSON logs with request/correlation ID, user/tenant ID, no secrets/PII.
- Log at boundaries and on errors (with cause), not every line. Levels mean something.
- Metrics for critical paths: rate, errors, duration (RED); health/readiness endpoints.

## 7. Security and performance
Always apply `../review/references/security.md` (authn/authz, injection, secrets) and, for queries/hot paths, `../review/references/performance.md` (N+1, indexes, pagination, caching). Measure with `EXPLAIN ANALYZE` / profiler before optimizing.

## 8. Tests
- Unit: business rules in services (no HTTP/DB).
- Integration: each endpoint through HTTP with a real DB (test container or isolated schema): happy path, validation 400, 401, 403/IDOR (user A vs B's resource), 404, conflict/idempotent retry, pagination boundary.
- Contract matches the schema/OpenAPI.

## Red flags
Endpoint without authz check · string-built SQL · list without pagination · ORM entity returned to client · float money · migration edited after apply · catch-and-ignore · retry on non-idempotent POST · secrets in logs · N+1 in a loop.
