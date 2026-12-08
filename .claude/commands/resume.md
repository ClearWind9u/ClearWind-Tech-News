---
description: Resume work in a new session or after context compaction from durable project memory, without redoing or losing anything.
---

Follow `session` → Resume:
1. Read `docs/ai/STATE.md`, its linked spec/plan, `python .agents/skills/session/scripts/memory.py show --tail 15`.
2. `git status`, `git branch --show-current`, `git log --oneline -10`, `git stash list`.
3. Reconcile memory vs git: tasks marked done have their changes/commits; uncommitted changes are explained by the last log entries. Report any mismatch to the user instead of guessing.
4. Re-run the verification baseline if code changed since it was recorded.
5. Reply (Vietnamese, ≤ 10 lines): where we are, what's verified, open questions/approvals still pending, the exact next step. Then continue only if nothing is pending from the user.
6. `log start "resumed: <next step>"`.
