# AGENTS.md — Engineering Operating Manual

Portable agent kit. Source of truth: `.agents/` (skills, agents, workflows). Human guide: `.agents/README.md`.
**Always reply to the user in Vietnamese.** Code, identifiers, commits and docs stay in English unless the project says otherwise.

## 1. Ground rules (always on)

1. **No guessing.** Work only from: the user's request, the code, project docs, tool output, official docs. Never invent APIs, versions, file paths, data, numbers or requirements. If something material is unknown or ambiguous, stop and ask one precise question (with your recommended answer). If you must proceed, list `ASSUMPTIONS:` explicitly and get them confirmed before building on them.
2. **Do exactly what was asked.** Every changed line traces to the request. No extra features, options, abstractions, refactors, renames or "improvements" nobody asked for. Mention unrelated problems; don't fix them. Match the existing style and structure.
3. **Smallest complete change.** Prefer, in order: not needed → reuse what the codebase has → standard library/platform → installed dependency → minimal new code. Never add a dependency for a few lines. Finish every place the change must reach (callers, tests, fixtures, config, exports).
4. **Never cut:** input validation at trust boundaries, error handling that prevents data loss, security, accessibility, anything the user asked for.
5. **Evidence before claims.** No "done/fixed/passing" without running the command that proves it in this session and reading its output. Report failures and skipped checks plainly.
6. **Push back with reasons** when a request has a concrete downside; then accept the user's informed decision. No flattery, no performative agreement.
7. **Safety.** Ask before anything destructive or outward-facing (delete data, `reset --hard`, `clean`, force-push, push, deploy, publish, shared-DB migrations); snapshot first (WIP commit / stash / backup) and log where. Never commit secrets. Don't commit or push unless asked.
8. **Token discipline.** Read only what the task needs; load skill references only when their branch applies; keep replies short: result first, then what was verified, then risks/what was skipped (1–2 lines).

## 2. Project memory (always on — prevents context loss)

Durable memory lives in `docs/ai/` (`session` skill; tool: `python .agents/skills/session/scripts/memory.py`):
- `STATE.md` — goal, active spec/plan, task checklist, **exact next step**, verification baseline, open questions. Keep current.
- `DECISIONS.md` — append-only; every decision that changes what gets built (`memory.py decide`).
- `log/YYYY-MM.md` — append-only audit trail (`memory.py log <type> "<line>"`; secrets auto-redacted).

**Session start:** read `STATE.md` + `git status` before acting (Claude Code injects STATE via hook). After any gap or compaction, trust files and git over recollection.
**Checkpoint (write) after:** user approval · decision · each finished task (verify result + files) · review verdict · blocker · before risky ops · before the session ends or context grows long.
Approvals not recorded in the log don't exist. Skip memory only for trivial one-shot tasks.

## 3. Workflows (`.agents/workflows/`, run as `/name`)

| Workflow | Use for |
|---|---|
| `/new-project` | Idea → spec → setup → plan → build → release check |
| `/feature` | One feature end to end |
| `/build` | Execute an approved plan task by task (resumable) |
| `/bugfix` | Reproduce → root cause → regression test → fix |
| `/release-check` | Parallel specialist review → GO/NO-GO + rollback |
| `/resume` · `/handoff` | Continue from memory · checkpoint for the next session |
| `/retro` | Improve checks, docs and the kit from what went wrong |

No workflow invoked? Size the task: trivial & fully specified → do → verify → report. Otherwise follow the matching workflow's steps.

## 4. Continuous review (non-negotiable for non-trivial work)

| Gate | When | How |
|---|---|---|
| Spec | before planning | acceptance criteria approved by the user (logged) |
| Plan | before code | self-review checklist + user approval |
| Test | every slice | test seen failing, then passing; full suite green |
| Task review | after every task | `review` on the task diff; fix Critical/Important before the next task |
| Checkpoint | every ~3 tasks | full suite + lint + typecheck + build |
| Final review | before done/merge | fresh `code-reviewer` (+ `security-auditor` / `ui-designer` when relevant) |
| Done | before any completion claim | `verify` — Definition of Done with evidence |

## 5. Skills (`.agents/skills/<name>/SKILL.md`, auto-discovered; descriptions say when)

`setup` · `spec` · `plan` · `implement` · `debug` · `review` · `verify` · `frontend` · `backend` · `architecture` · `ship` · `session` · `learn` (only when asked) · `impeccable`. Use a skill whenever its description matches; read its `references/` only when a step points there.

## 6. Subagents (`.agents/agents/`)

Dispatch only when fresh context or parallel work pays for itself. Give each a precise brief (goal, spec/plan path, files, constraints, BASE..HEAD); never your whole history. Subagents don't spawn subagents. Verify their claims against the diff.
`architect` (design, read-only) · `code-reviewer` (diff review, read-only) · `security-auditor` (OWASP, read-only) · `test-engineer` (tests only) · `ui-designer` (UI audit/polish) · `debugger` (root cause).

## 7. Engineering defaults

- **Code:** intention-revealing names; small focused functions/files; explicit types at boundaries (no gratuitous `any`/casts); fail loudly, never swallow errors; no magic numbers; no dead or commented-out code; comment only the *why*.
- **Paths:** specs `docs/specs/`, plans `docs/plans/`, ADRs `docs/adr/`, memory `docs/ai/`, quality bar `CONSTRAINTS.md`.

## 8. Precedence

User's explicit instruction > this file > workflow > skill > defaults. If two sources conflict, say so and ask.

## 9. Project: ClearWind Tech News

Bilingual (VI/EN) tech-news digest. Next.js 15 App Router (React 18) + TypeScript + Tailwind + `lucide-react`; crawler `scripts/fetch_news.ts` (RSS + HN + Dev.to → Gemini → Zod) run by GitHub Actions; data in `data/news.json` (Git-as-Database, MongoDB/KV/Gist optional via `lib/db.ts`); hosted on Vercel.

- **Commands:** `npm run dev` · `npm run typecheck` · `npm run lint` · `npm test` (Vitest, `lib/**/*.test.ts`) · `npm run build` · `npm run fetch-news` · `npm run audit-links`. CI (`.github/workflows/ci.yml`) runs typecheck, lint, test, build on every push/PR to `develop`.
- **Invariants:** `INVARIANTS.md` is the source of truth (dark/light, 100% bilingual via `t.<key>`, lucide icons only, single ⌘K search, zero login, 0đ free tier, 3-point summaries, Zod before save/render). Read it before UI or pipeline work; change it only on user request.
- **Project rules:** `.agents/rules/*.md` (bilingual quality, data integrity, git flow, news pipeline, UI). Domain skills: `.agents/skills/{bilingual-it-translator, gemini-news-summarizer, rss-crawler-pipeline, data-integrity-guard, user-interest-recommendation-engine, speech-synthesis-and-audio-digest, github-actions-scheduler, vercel-deployment-guide, project-invariants-keeper, tasteful-modern-uiux, grounded-innovative-architect}`.
- **Git:** work on `develop` (or `feature/*` → PR into `develop`); `main` = production, merged weekly by `weekly_merge_develop_to_main.yml` (D-002). Bots commit `data/news.json` to `develop` every 6h — always `git pull --ff-only` before starting.
- **Data rules in code:** every storage read goes through `lib/normalize_articles.ts` (Zod, exactly 3 points, no template summaries, `hotScore` recomputed); home renders a subset and loads the rest from `/api/feed`.
- **Memory:** `docs/ai/` (section 2). `task_on_progress.md` and `architecture.md` are legacy notes; prefer `docs/ai/STATE.md`.
