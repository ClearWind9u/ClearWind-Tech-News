# Testing reference

## What a good test is
- Verifies **behavior through a public interface**; survives refactors. Reads like a spec: `rejects checkout when cart is empty`.
- **Name the production change that would make it fail** before writing it. If you can't, the test is useless.
- One behavior per test; "and" in the name → split.
- Expected values from an independent source (spec, worked example, literal) — never `expect(add(a,b)).toBe(a+b)`.
- Deterministic: freeze time, seed randomness, isolate filesystem/network, no `sleep` — wait on conditions.

## Test pyramid (default mix)
| Level | Share | Scope | Tools (pick what the project already uses) |
|---|---|---|---|
| Unit | ~70% | pure logic, one module | Vitest/Jest, Pytest, JUnit |
| Integration | ~20% | module + real DB/HTTP/queue (containers or in-memory adapters) | Supertest, Testcontainers, pytest fixtures |
| E2E | ~10% | critical user journeys only | Playwright |

## Mocking rules
- Mock only at **system boundaries** you don't own: third-party HTTP, payment, email, clock, randomness.
- Prefer a fake (in-memory adapter) over a mock; one adapter = hypothetical seam, two adapters = real seam.
- Never assert on mock internals when you can assert on an observable result.
- Understand a dependency's side effects before mocking it; a mock that skips a side effect the code relies on hides bugs.
- Test-only helpers live in test utilities, never in production classes.

## Edge-case checklist (pick what applies)
empty / null / undefined · zero, negative, max, overflow · single item, last item, duplicates · unicode, whitespace, very long strings · time zones, DST, leap day · invalid types · unauthorized / wrong owner · concurrent writes, retries, idempotency · dependency down / timeout / partial failure · pagination boundaries.

## Anti-patterns
- **Implementation-coupled**: tests private methods, mocks internal collaborators, verifies by querying the DB behind the interface.
- **Tautological**: passes by construction.
- **Horizontal slicing**: all tests first, then all code — tests verify imagined behavior.
- **Snapshot dumping**: huge snapshots nobody reads.
- **Flaky tolerance**: retries to hide nondeterminism. Fix the cause.

## Web E2E (Playwright)
- Locate by role/label/text (`getByRole('button', { name: 'Save' })`), not CSS chains.
- Wait for state (`expect(locator).toBeVisible()`), never fixed timeouts.
- For dynamic apps wait for the app to be ready (network idle or a ready marker) before inspecting the DOM.
- Capture screenshot + console errors on failure; fail the test on unexpected console errors.
- Run at least desktop (1440) and mobile (390) viewports for UI journeys.
