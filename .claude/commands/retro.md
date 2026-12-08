---
description: Retrospective on a session — find what slowed or misled the agent and propose concrete improvements to checks, docs or the kit.
---

Input: $ARGUMENTS (session/feature to review; default: this session plus `docs/ai/log/`).

1. Read the audit log, DECISIONS, the diff, and failures/rework in this session.
2. Find candidates, each with evidence:
   - **Missed by a check** — a mistake lint/type/test/CI could have caught → propose the deterministic check (prefer a check over a new rule).
   - **Navigation** — time lost finding files/commands → a pointer in README/STATE.
   - **Review gap** — reviewer missed something → a line in CONSTRAINTS.md or the `review` skill.
   - **Rule noise** — AGENTS.md/skill lines that changed nothing → delete (every always-loaded line costs tokens).
   - **Missing info** — logs, env, docs the agent lacked → how to expose them.
   - **Memory gap** — context lost or redone work → what STATE/log entry was missing.
3. Present candidates by severity with the exact proposed edit. Apply only the ones the user approves; then run `.agents/scripts/check-kit.ps1` if the kit changed.
