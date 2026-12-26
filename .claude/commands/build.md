---
description: Execute an approved plan task by task with TDD, review after every task, and a resumable progress ledger.
---

Input: $ARGUMENTS (plan path; empty → the plan linked in `docs/ai/STATE.md`; none → stop and run `plan` first, never invent tasks).

## Setup
1. Read STATE, the plan, its spec, `git status`, `git log --oneline -10`. Tasks ticked in the plan/STATE with a recorded commit or log entry are **done** — never redo them; resume at the first unticked task.
2. Baseline: run the full test suite once; record `log verify "baseline: <cmd> -> <result>"`. Red baseline → report and ask before building on it.

## Per task (repeat)
1. **Start** — re-read the task (files, interfaces, acceptance). `log start "Task N: <title>"`.
2. **Implement** — `implement`: RED → verify RED → GREEN → full suite → refactor. Output differs from plan's expected → plan wrong? record a ruling (`decide`) and continue; code wrong? `debug`.
3. **Per-task review** — `review` on this task's diff (self-review; dispatch `code-reviewer` for risky or large tasks). Fix Critical/Important now, test-first.
4. **Checkpoint** — tick the task in plan + STATE (next step updated); `log verify "<cmd> -> <result>"`, `log change "<files>[, commit <sha>]"`. Commit per task only if the user allowed commits.
5. Every 3 tasks or ~30 min of work: full suite + lint + typecheck + build; update STATE.

## Stop and ask only for
Irreversible/destructive or security-sensitive actions · ambiguity the spec doesn't settle and a wrong guess is costly · 3 failed fix attempts · red baseline. Record the question in STATE "Open questions" + `log blocker`.

## Finish
All tasks ticked → hand back to the calling workflow (final review in `/feature`) or run `/release-check`. `log handoff "build complete: <summary>"`.
