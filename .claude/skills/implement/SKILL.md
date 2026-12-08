---
name: implement
description: Implements code in thin verified slices with test-driven development (red-green-refactor) and the smallest complete change. Use when writing or changing production code, executing a plan task, fixing a bug after its root cause is known, or when the user says build, implement, TDD, or red-green.
---

# Implement — thin slices, test first, smallest change

## Iron laws
```
NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST
NO SLICE IS DONE UNTIL THE FULL SUITE IS GREEN
```
Exceptions only with the user's OK: throwaway prototypes, generated code, pure config. Wrote code before the test? Delete it and restart from the test.

## Before the first slice
1. Read the code you will touch and **every caller** of what you change (grep). List every place the change must reach: callers, tests, fixtures, config, exports, docs.
2. Find the project's commands (test, lint, typecheck, build) from `package.json` / `pyproject.toml` / Makefile / README. Never assume them.
3. Agree the **seams** (public interfaces) you will test at. Test at seams, never internals.
4. Check library APIs against the **installed version** (lockfile + official docs). Never write an API from memory when unsure.

## The slice loop (one behavior at a time)
1. **RED** — write one minimal test for the next behavior: clear name, real code, exact expected values from the spec (never recomputed the way the code does).
2. **Verify RED** — run it. It must *fail* (not error) for the expected reason. Passes already? You are testing existing behavior — fix the test.
3. **GREEN** — write the simplest code that passes. No speculative options, no "for later" code.
4. **Verify GREEN** — run the test, then the full suite. Output pristine (no new warnings). Fix code, not the test.
5. **REFACTOR** — only while green: remove duplication, improve names. No new behavior.
6. **Commit point** — the slice is a coherent, revertible unit (commit only if the user allows commits).

## Smallest complete change
Take the first option that fully works: not needed → already in codebase (reuse the way neighbors do) → stdlib/platform → installed dependency → one readable line → minimal new code.
- No abstraction with one implementation, no config nobody sets, no wrapper that only passes through.
- Code you move keeps its validation and error handling.
- Between equal-size options, pick the one correct on edge cases.
- A deliberate shortcut gets a comment: `shortcut: <limit>, <when to upgrade>`.
- Keep it compilable and runnable after every slice. Incomplete features stay behind a flag or unexported.

## Bug fixes
Root cause first (`debug` skill). Then: failing regression test that reproduces the bug → fix the root cause once in shared code (not in one caller) → prove the test fails without the fix and passes with it.

## When stuck
| Symptom | Meaning |
|---|---|
| Hard to test | Interface is wrong — simplify it, inject dependencies |
| Must mock everything | Too coupled — move I/O to the edges |
| Huge test setup | Design too complex |
| 3 failed attempts | Stop; re-read the spec/code; ask the user |

Read `references/testing.md` when writing tests for a new kind of code, choosing what to mock, or tests feel brittle.

## Red flags — stop and restart the slice
Test written after code · test passed on first run · "I'll add tests later" · touching files outside the plan · "while I'm here" refactors · adding a dependency for a few lines · claiming done without the full-suite run.
