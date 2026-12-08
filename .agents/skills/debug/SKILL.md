---
name: debug
description: Finds the root cause of bugs before fixing them, using a tight feedback loop and one-hypothesis-at-a-time testing. Use for any bug, crash, failing or flaky test, build failure, wrong output, or performance regression, and before proposing any fix.
---

# Debug — root cause before fixes

```
NO FIX WITHOUT A CONFIRMED ROOT CAUSE
```
Symptom patches are failures. Use this especially under time pressure and when a "quick fix" looks obvious.

## Phase 1 — Build a feedback loop (most of the work)
Get a fast, deterministic pass/fail signal that goes red on **this** bug. In order of preference:
1. Failing automated test at the nearest seam (unit → integration → e2e).
2. curl/HTTP script against the running dev server.
3. CLI run with a fixture input, diffed against known-good output.
4. Headless browser script (Playwright) asserting on DOM/console/network.
5. Replay a captured request/payload/event log in isolation.
6. Minimal harness that calls the failing code path directly.
7. Fuzz/property loop for "sometimes wrong".
8. `git bisect run <script>` when it worked at a known earlier commit.
Then tighten it: faster, sharper assertion (the exact symptom, not "didn't crash"), deterministic (pin time, seed, isolate FS/network). Redact secrets in anything you print.

## Phase 2 — Gather evidence
- Read the full error and stack trace: file, line, code, message.
- What changed? `git log -p`, `git diff`, dependency/config/env changes.
- Multi-component systems: log what enters and leaves each boundary (API → service → DB; CI → build → deploy) and run once to find *which layer* breaks.
- Trace bad values backwards to their origin; fix at the source.
- Compare with a similar working path; list every difference, however small.

## Phase 3 — Hypothesis loop
1. Write one hypothesis: "X is the cause because Y; if true, changing Z will flip the loop".
2. Make the smallest change that tests only that (one variable).
3. Result confirms → Phase 4. Refutes → new hypothesis; revert the probe; never stack fixes.
4. Don't know? Say "I don't understand X" and gather more data or ask.

## Phase 4 — Fix
1. Turn the loop into a committed regression test (failing).
2. One fix at the root cause; no "while I'm here" changes.
3. Prove it: test fails without the fix, passes with it; full suite green; original symptom gone.
4. Remove all temporary instrumentation.

## Stop rule
3 fixes failed → stop. The model of the system is wrong or the architecture is the problem. Report what you know, what you ruled out, and ask before attempt #4.

## Report format
```
Symptom: <observed vs expected>
Root cause: <file:line — why it happens>
Evidence: <loop / logs / bisect result>
Fix: <what changed>   Regression test: <name>   Verified: <commands + results>
```
