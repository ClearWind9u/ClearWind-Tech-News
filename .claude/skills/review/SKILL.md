---
name: review
description: Reviews a diff for correctness, security, performance, tests and simplicity, with evidence-backed findings ranked by severity; also governs how to handle review feedback. Use before declaring work done, before merge, when asked to review code or a PR, and when receiving review comments.
---

# Review — like the engineer who gets paged when it breaks

Priority: **correct → safe → holds under expected load → tested → fast → lean.**

## 1. Understand first
- Target: what the user names (files, branch, PR); default = uncommitted changes, else last commit. Get the diff: `git diff`, `git diff --staged`, or `git diff <base>..<head>`.
- Read the spec/plan/acceptance criteria the change claims to meet.
- Read the diff, then what it touches: callers of every changed function, the functions it calls, its tests. A changed signature/return/behavior → grep every caller.
- Find the expected load (README, deploy config) and state which load you assumed.

## 2. Review tests first
Do tests exist for each new behavior and bug fix? Would they fail if the code broke? Do they test behavior (not mocks)? Edge cases covered?

## 3. Five axes
1. **Correctness** — matches the spec; edge cases (empty, zero, last item, rounding, time zones, null); error paths; off-by-one; async/race issues; a caller broken by the change; fix applied in one caller while the shared code stays broken.
2. **Security** — untrusted input validated at the boundary; injection (SQL/NoSQL/shell/path); XSS; authn + authz on every resource (IDOR); secrets/PII in code or logs; unsafe deserialization; SSRF/open redirect. Risky change → read `references/security.md`.
3. **Performance & scale** — N+1 queries, unbounded lists/memory, missing pagination/indexes, O(n²) on large input, check-then-write races, per-process state that must be shared, work in hot loops, frontend re-renders/bundle size. Hot path → read `references/performance.md`.
4. **Architecture & readability** — logic in its owning module; reuses the canonical helper; no feature logic leaking into shared code; explicit types at boundaries; does a refactor reduce concepts or just move them?
5. **Lean & quality bar** — weakened checks are Critical unless user-approved: new `@ts-ignore` / `eslint-disable` / `# type: ignore`, skipped or deleted tests, removed assertions, lowered thresholds (see `CONSTRAINTS.md` if present). Also: dead code, unused options, speculative abstraction (one implementation), near-duplicates that must change together, a dependency added for a few lines, a function doing several unrelated jobs.

## 4. Verify each finding before reporting
- Every finding needs a **concrete failure case**: "input/situation X → wrong result Y". No case, no finding.
- Re-read the lines: the caller exists, the value can really be null, the code really is unused.
- Propose the smallest fix; prefer fixes that delete code. No style taste, no vague "consider".
- A `shortcut:` comment naming its limit is a decision, not a finding — unless the expected load crosses it.

## 5. Output
```
What this change does: <2–3 sentences>
Critical (blocks merge): bug, security hole, data loss, breaks at expected load
  - file:line — problem — failure case — fix
Important (fix before continuing): risky logic without a test, real slowness, duplication, mixed responsibilities
Minor (optional): small speedups, shorter forms
Not reviewed / assumptions: <what you didn't check>
Verdict: Ready | Ready with fixes | Not ready — <one-line reason>
```
Skip empty groups. Never "LGTM" without having read the code. Don't soften real bugs. The caller (not a read-only reviewer subagent) records the verdict: `memory.py log review "<scope>: <verdict>, <n> Critical / <n> Important open"`.

## Cadence
Task review after every plan task (task diff) · checkpoint review every ~3 tasks · final whole-branch review with a fresh `code-reviewer` before done/merge · `/release-check` fan-out before release. Diff > ~400 lines → review in passes by module and say so.

## Receiving review feedback
1. Read all items; restate unclear ones and ask **before** implementing any (items are often related).
2. Verify each against the codebase: is it correct here? does it break something? was there a reason for the current code?
3. Wrong suggestion → push back with technical evidence (code, test). Can't verify → say what you'd need.
4. Implement one item at a time, test after each. No performative agreement ("Great point!") — just fix or explain.
