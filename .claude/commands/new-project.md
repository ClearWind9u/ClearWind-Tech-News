---
description: Start a new project from idea to first release — setup, spec, plan, build, release check.
---

Input: $ARGUMENTS (if empty, use the user's message as the project idea).

1. **Memory** — `session`: `memory.py init`; `log start "new project: <idea>"`.
2. **Spec** — `spec`: goal, users, scope/non-goals, MVP acceptance criteria. Save `docs/specs/<date>-mvp.md`. ⛔ Gate: user approves → `log approval`.
3. **Setup** — `setup`: stack decision (options + recommendation, user picks → `decide`), scaffold with official generator, commands table, CONSTRAINTS.md, CI, memory filled. ⛔ Gate: all commands green from clean state; user approves the stack → `log approval`.
4. **Architecture** — `architecture` (+ `backend` / `frontend`): module layout, data model, API contract, design tokens. Costly-to-reverse choices → ADR. Optional: `architect` agent for an independent check.
5. **Plan** — `plan`: vertical slices, MVP first. Save `docs/plans/<date>-mvp.md`, link from STATE. ⛔ Gate: user approves the plan → `log approval`.
6. **Build** — run the `/build` workflow until all tasks are done.
7. **Release check** — run `/release-check`. ⛔ Gate: GO + user approval → `log approval`.
8. **Ship** — `ship`: README (setup, commands, env), changelog, tag/deploy only if the user asks. `log handoff` with what's next (v2 backlog).
