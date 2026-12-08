---
description: Deliver one feature end to end — spec, plan, test-driven build with per-task review, final review, verified result.
---

Input: $ARGUMENTS (feature request; if empty, use the user's message).

1. **Resume context** — read `docs/ai/STATE.md`; missing → `memory.py init` (`session`). `git status`. Dirty tree with unrelated changes → ask before continuing. Not on a feature branch → propose `git switch -c feat/<name>` (`ship`).
2. **Spec** — `spec` (+ `frontend` for UI, `backend` for API/DB). Save `docs/specs/<date>-<feature>.md`. ⛔ Gate: user approves acceptance criteria → `log approval`.
3. **Plan** — `plan`. Save `docs/plans/<date>-<feature>.md`; STATE: goal, links, task checklist, next step. ⛔ Gate: user approves plan → `log approval`.
   Single-task feature: skip the plan file and `/build`; do one `implement` slice + `review` on its diff, update STATE + log, go to step 5.
4. **Build** — run `/build`: every task = TDD slice → per-task review → STATE + log update.
5. **Final review** — `review` on the whole branch (`git diff <base>...HEAD`) with a fresh `code-reviewer` agent; add `security-auditor` for auth/payments/input/files/external calls, `ui-designer` for UI. Fix Critical/Important (each fix test-first), re-review once.
6. **Verify** — `verify`: Definition of Done + each acceptance criterion ticked with evidence; UI checked in a browser at 390 and 1440.
7. **Close** — `log review` + `log verify`; STATE: feature done, next step. Offer `ship` options (commit / PR / keep) — act only on the user's choice.
