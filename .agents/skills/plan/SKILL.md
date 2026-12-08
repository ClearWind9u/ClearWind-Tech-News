---
name: plan
description: Breaks an approved spec into small, ordered, independently verifiable tasks with exact files, interfaces and verify commands. Use when you have a spec or clear requirements for multi-step work, when a task feels too big to start, or before delegating work to subagents.
---

# Plan — decisions the implementer cannot make alone

A plan is written for a competent engineer who has not seen this codebase or spec. It records **which files, which names/signatures, which spec values, which tests prove each task**. A plan longer than the code it describes has written the code; a line that decides nothing ("handle edge cases", "add validation", "TBD") is a gap.

## Process
1. **Scope check.** Spec spans independent subsystems → one plan per subsystem.
2. **File map.** List files to create/modify and the single responsibility of each. Follow existing project structure; split by responsibility, not layer.
3. **Slice vertically.** Each task delivers one thin end-to-end behavior that is testable on its own (prefer over "all models, then all APIs, then all UI"). Put risky/unknown work first.
4. **Write tasks** with the template below. Size: one task ≈ one test cycle a reviewer could accept or reject independently.
5. **Checkpoints** every ~3 tasks: full suite + lint + typecheck + build (+ manual check for UI).
6. **Self-review** (below). Save to `docs/plans/YYYY-MM-DD-<feature>.md`, link it and the task checklist from `docs/ai/STATE.md`, show it and get approval (`log approval`) before implementing.

## Task template
```markdown
### Task N: <behavior>
Files: create `path`, modify `path:lines`, test `path`
Interfaces: consumes <exact signatures from earlier tasks>; produces <exact names/types later tasks use>
- [ ] Write failing test `<test name>` asserting <exact spec values>
- [ ] Run `<command>` → expect FAIL: <reason>
- [ ] Implement `<signature>` in `<file>` (one line on approach if a choice exists)
- [ ] Run `<command>` → expect PASS; run full suite → green
Acceptance: <which spec criteria this satisfies>
```

## Plan header
```markdown
# <Feature> Plan
Goal: <one sentence>   Spec: <path or link>   Stack: <key tech + versions>
Global constraints: <verbatim from spec, one per line>
Review focus: <up to 5 inputs/failure modes the spec implies but no task tests yet → add a test for each to its owning task>
```

## Self-review checklist
- Every spec requirement maps to a task (list gaps → add tasks).
- Every step lets the implementer write exactly one reasonable thing.
- Names/types consistent across tasks (`clearLayers` vs `clearAllLayers` is a bug).
- Each task has a runnable verify command with expected output.
- Plan length is proportional to the spec.

## Execution
Run the `/build` workflow (`.agents/workflows/build.md`): one task at a time, `review` after each, progress ticked in the plan + STATE so work survives context loss.
- Tasks tightly coupled or few → implement inline.
- Tasks independent and many → optionally one fresh subagent per task + `code-reviewer` after each. Ask the user which; recommend one with a reason.
