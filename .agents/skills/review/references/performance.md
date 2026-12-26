# Performance checklist

## Rule: measure → fix the bottleneck → measure again → keep or revert
Never optimize without a baseline number. Log every attempt (including reverted ones) with before/after numbers. Add a guard (benchmark, budget, test) so it can't regress.

## Backend / database
- **N+1**: a query inside a loop → batch (`IN (...)`, `JOIN`, DataLoader, ORM `include`/`select_related`/`prefetch_related`).
- **Indexes**: every `WHERE`, `JOIN`, `ORDER BY` column on large tables; check with `EXPLAIN (ANALYZE)`. Composite index order = equality columns first, then range/sort.
- **Select only needed columns**; never `SELECT *` on wide tables in hot paths.
- **Pagination** on every list endpoint (cursor/keyset for large or changing data; offset only for small).
- **Transactions** short; no network calls inside a DB transaction. Use row locks / optimistic versioning for check-then-write.
- **Connection pooling** sized to DB limits; reuse HTTP clients.
- **Caching**: only with a measured need; define key, TTL and invalidation; never cache per-user data under a shared key.
- **Async work**: slow/side-effect work (email, webhooks, image processing) → queue with retries + idempotency.
- **Timeouts** on every outbound call; retries with exponential backoff + jitter; circuit breaker for flaky deps.
- **Memory**: stream large files/results; no unbounded in-memory lists/maps/caches.
- **Complexity**: avoid O(n²) on input that can grow (nested loops, `array.includes` inside loops → use Set/Map).

## Frontend
- Core Web Vitals targets (p75): **LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1**.
- Images: modern formats (AVIF/WebP), explicit width/height or aspect-ratio, `loading="lazy"` below the fold, priority for the LCP image, responsive `srcset`.
- Fonts: ≤2 families, `font-display: swap`, preload the critical one, subset.
- JS: code-split by route; avoid heavy deps for small features (check bundle size); defer non-critical scripts.
- React: stable keys; avoid recreating objects/functions passed to memoized children only when profiling shows re-render cost; virtualize lists > ~100 rows; avoid effects that set state on every render.
- Network: avoid request waterfalls (parallelize, prefetch); cache static assets with hashed names + long `max-age`.
- Animation: only `transform` and `opacity`; no layout thrashing (batch reads before writes).

## Tools
Lighthouse / PageSpeed, Chrome DevTools Performance, `EXPLAIN ANALYZE`, `pg_stat_statements`, slow-query log, APM traces, `autocannon`/`k6` for load, `py-spy`/`clinic` for profiling.
