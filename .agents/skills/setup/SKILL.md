---
name: setup
description: Bootstraps a new project or onboards an existing repo — stack decision, runnable commands, quality bar (CONSTRAINTS.md), lint/typecheck/test tooling, CI, env handling, project memory. Use when starting a project, adopting the kit in a repo, or when no quality bar or CI exists.
---

# Setup — a project the agent can work in safely

Goal: every later skill can run one command per check, and the quality bar is written down, not remembered.

## 1. Detect before asking (existing repo)
Manifests (`package.json`, `pyproject.toml`, lockfiles) → stack + versions; test runner and existing tests; linters/formatters configs; CI (`.github/workflows/`); env files (`.env.example`); `README`. Run the test suite once to get the baseline. Record findings, don't re-decide what the project already chose.

## 2. New project: decide the stack with the user
Use `spec` for goal/users/scale. Then propose (2–3 options, trade-offs, recommendation) and get approval for: language + framework, database, auth approach, hosting, package manager. Prefer boring, well-documented, already-known tech. Record each choice with `session` → `decide`. Scaffold with the framework's **official** generator at a pinned version (check current docs, never from memory).

## 3. Commands table (put in README and STATE)
| Purpose | Command |
|---|---|
| install | e.g. `npm ci` / `uv sync` |
| dev | |
| test (all) / test (one file) | |
| lint / format | |
| typecheck | |
| build | |
| e2e | |
Every command must actually run green before setup is done.

## 4. Quality bar → `CONSTRAINTS.md`
Ask the user which dimensions matter; offer defaults with reasons:
| Dimension | Default | Checked by |
|---|---|---|
| Types | 0 errors | `tsc --noEmit` / `mypy` / `pyright` |
| Lint | 0 errors (project config) | eslint / biome / ruff |
| Tests | all pass; changed lines ≥ 80% covered | runner + coverage |
| Secrets | none in source | `gitleaks` or the grep in `review/references/security.md` |
| Dependencies | no high/critical advisories | `npm audit` / `pip-audit` / `osv-scanner` |
| Frontend (if any) | 0 serious axe violations; LCP ≤ 2.5s, CLS ≤ 0.1 | axe / Lighthouse |
Add an **Exceptions** table (rule, path, reason, expiry ≤ 90 days). Guard the bar: new `@ts-ignore`, `eslint-disable`, `# type: ignore`, skipped/deleted tests, removed assertions or lowered thresholds in a diff are review findings (Critical unless the user approved and an exception row exists).

## 5. Tooling (only what's missing; ask before adding dependencies)
- Formatter + linter + typecheck wired to package scripts.
- Pre-commit hook running format + lint on staged files (husky + lint-staged, or `pre-commit`) — optional, ask.
- `.gitignore` (deps, build, coverage, `.env*`, keys), `.env.example` with placeholders, env validated at startup.
- `.editorconfig` if the team mixes editors.

## 6. CI (GitHub Actions default; mirror local commands exactly)
Job order: install (cached) → lint → typecheck → unit/integration tests → build → (e2e on preview). Fail fast; same versions as local (`.nvmrc` / `python-version`). Integration tests use a service container DB. Add Dependabot/Renovate for dependency updates. CI failures go back to the agent as the exact failing log section.

## 7. Agent kit + memory
Kit installed (`.agents/`, `AGENTS.md`); run `python .agents/skills/session/scripts/memory.py init`; fill `docs/ai/STATE.md` with goal, commands and baseline; `log start`.

## Done when
All commands in the table run green from a clean clone · CONSTRAINTS.md agreed · CI green on a trivial PR · STATE.md filled · the user approved the stack decisions (logged).
