---
name: ship
description: Git hygiene and delivery — branches, atomic Conventional Commits, PR descriptions, finishing a branch, and release readiness with rollback. Use when committing, branching, writing a PR, merging, tagging a release, or deploying.
---

# Ship — small, reversible, reviewed

Commit, push, merge or deploy **only when the user asked**. Pushing, merging, force operations, tagging and deploying are outward-facing: confirm first.

## Before committing
1. `verify` passed (tests, lint, typecheck, build) — with output from this session.
2. `git status` + `git diff --staged`: only task-related files; no secrets (`git diff --cached -i -G'password|secret|api_key|token' --name-only`), no `.env`, build output, debug logs, large binaries.
3. Stage explicit paths (`git add <files>`), not `git add -A`, unless the whole tree is the task.

## Commits
- Atomic: one logical change per commit; tests and code together; the tree builds at every commit.
- Conventional Commits: `type(scope): imperative summary` (≤ 72 chars). Types: `feat fix refactor perf test docs style build ci chore revert`. Body explains *why*; `BREAKING CHANGE:` footer when applicable.
- Never rewrite published history; never `--no-verify`; fix the hook failure instead.

## Branches
- Never work directly on `main`/`master` without consent → `git switch -c <type>/<short-desc>` (e.g. `feat/task-pagination`).
- Keep branches short-lived; rebase or merge `main` in regularly to surface conflicts early.
- Large work: stack small PRs (each reviewable in < 30 min, ideally < 400 changed lines).

## PR description
```markdown
## What & why
<problem and outcome, link to spec/issue>
## How
<key decisions, trade-offs>
## Verification
<commands run + results; screenshots for UI (mobile + desktop)>
## Risk & rollback
<what could break, how to revert / feature flag>
```

## Finishing a branch
1. Full suite green on the branch tip; `review` done on the whole branch diff (`git diff main...HEAD`).
2. Offer options to the user: merge locally · push + PR · keep branch · discard. Do the chosen one only.
3. Clean up temporary branches/worktrees only after the work is merged or explicitly discarded.

## Release / deploy checklist
- [ ] Changelog / version bump (SemVer: breaking = major, feature = minor, fix = patch)
- [ ] Migrations backward-compatible with the running version; tested on a copy of prod-like data
- [ ] Config/env vars present in the target environment
- [ ] Feature flag for risky changes; staged rollout when possible
- [ ] Monitoring/alerts cover the new path; know which dashboard to watch
- [ ] Rollback plan written and tested (previous artifact, down migration or forward fix)
- [ ] User explicitly approved the deploy
