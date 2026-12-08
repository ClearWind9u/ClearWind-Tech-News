---
name: verify
description: Final gate that requires fresh command evidence and the Definition of Done before any claim that work is complete, fixed or passing. Use before saying done/fixed/works, before committing, opening a PR, moving to the next task, or reporting a subagent's result.
---

# Verify — evidence before claims

```
NO COMPLETION CLAIM WITHOUT FRESH VERIFICATION EVIDENCE FROM THIS SESSION
```

## Gate (for every claim)
1. **Identify** the command that proves the claim.
2. **Run** it fully and fresh (not a previous run, not a subset).
3. **Read** the output: exit code, failure count, warnings.
4. **State** the result with the evidence — or the actual failing status.

| Claim | Requires | Not sufficient |
|---|---|---|
| Tests pass | full suite output, 0 failures | one file passing, "should pass" |
| Builds | build command exit 0 | lint passing |
| Types OK | `tsc --noEmit` / mypy / pyright clean | IDE shows no red |
| Bug fixed | original symptom re-tested + regression test red→green | code changed |
| UI works | ran it in a browser (screenshot / Playwright) at desktop + mobile | "the component compiles" |
| Requirements met | each acceptance criterion checked one by one | tests green |
| Subagent finished | inspected the diff yourself | agent said "success" |

Words like "should", "probably", "seems to", "Done!" before evidence = stop and run the check.

## Definition of Done
**Correctness**
- [ ] Every acceptance criterion met (checked one by one against the spec)
- [ ] Behavior verified at runtime, not only compiled
- [ ] New behavior/bug fix covered by tests seen failing then passing
- [ ] Full test suite green; no new warnings
- [ ] Edge cases and error paths handled

**Quality**
- [ ] `review` done; no open Critical/Important findings
- [ ] Lint, format, typecheck pass
- [ ] Diff contains only task-related changes; no debug output, dead or commented-out code
- [ ] No secrets; inputs validated at trust boundaries

**Integration** (when relevant)
- [ ] Migrations, config, env vars, feature flags accounted for and documented
- [ ] Backward compatibility of public APIs considered
- [ ] README/API docs updated for user-visible changes

**Memory**
- [ ] `docs/ai/STATE.md` updated (task ticked, next step); verification logged (`memory.py log verify "<cmd> -> <result>"`)

## Report format (reply in Vietnamese)
```
Kết quả: <what was done>
Đã kiểm chứng: <command → result>, ...
Chưa kiểm / rủi ro: <skipped checks, assumptions, known limits>
```
