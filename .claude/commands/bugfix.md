---
description: Fix a bug the right way — reproduce, root cause, regression test first, minimal fix, review, verify.
---

Input: $ARGUMENTS (bug report: symptom, steps, expected vs actual; if empty, use the user's message).

1. **Record** — read STATE (missing → `memory.py init`), `git status`; `log start "bug: <symptom>"`.
2. **Reproduce + root cause** — `debug`: build a red feedback loop, test one hypothesis at a time, confirm the root cause (file:line + mechanism). Hard or second attempt → `debugger` agent. Missing info → ask with the exact data needed.
3. **Regression test** — turn the loop into a committed test; run it: must FAIL for the bug's reason.
4. **Fix** — `implement`: smallest fix at the root cause in shared code (grep all callers); test GREEN; full suite green; remove instrumentation.
5. **Review** — `review` the diff: same bug elsewhere? callers affected? security impact?
6. **Verify** — `verify`: original symptom gone (re-run the user's steps), red→green shown, suite green.
7. **Close** — `log verify` + `log change`; report in the debug report format. Commit (`fix(scope): ...`) only if asked.
