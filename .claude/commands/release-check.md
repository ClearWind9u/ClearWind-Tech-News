---
description: Pre-release gate — parallel specialist reviews merged into one GO/NO-GO decision with a rollback plan.
---

Input: $ARGUMENTS (range or branch; empty → `git diff <main>...HEAD`, or uncommitted changes if no branch).

1. **Automated checks** — full test suite, lint, typecheck, build, dependency audit, secret scan (commands from README/STATE). Any red → NO-GO, stop.
2. **Fan-out (parallel, one message)** — dispatch with the same brief (scope, spec path, BASE..HEAD):
   - `code-reviewer` — five-axis review
   - `security-auditor` — threat model + OWASP
   - `test-engineer` — coverage map and gaps (audit only, no edits)
   - `ui-designer` (mode: audit) — only if the change touches UI
   Skip the fan-out only if the diff is ≤ 2 files, < 50 lines, and touches no auth, payments, data access, config or env; then run `review` yourself.
3. **Merge (you, not a subagent)** — dedupe findings; verify each Critical against the code; check what no persona covers: migrations, env vars, feature flags, monitoring, docs/changelog, accessibility.
4. **Decision**
```markdown
## Release decision: GO | NO-GO
Blockers: <source: finding — file:line>
Should fix: ...
Accepted risks (user-approved only): ...
Rollback: trigger <signals> · steps <exact> · data impact <none/...>
Evidence: <commands → results>
```
Any Critical/High → NO-GO unless the user explicitly accepts the risk (`decide ... --by user`).
5. **Record** — `log review "release-check: GO/NO-GO, <n> blockers"`; update STATE.
