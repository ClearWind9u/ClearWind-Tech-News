---
name: session
description: Keeps durable project memory (STATE.md, decision log, append-only audit log) so context survives sessions, compaction and handoffs. Use at session start, after each task, decision or approval, before risky operations, before ending a session, and for resume/handoff/checkpoint.
---

# Session — the repo remembers, not the conversation

Conversation memory dies on compaction or a new session. Durable files and `git` do not. After any gap, **trust files + `git status` + `git log` over your recollection.**

## Files (`docs/ai/`, created by `init`; commit them with the work unless the user opts out)
| File | Holds | Write style |
|---|---|---|
| `STATE.md` | Goal, active spec/plan/branch, task checklist, **next step**, verification baseline, open questions, risks | Overwrite to stay current, ≤ ~80 lines |
| `DECISIONS.md` | Every decision that changes what gets built (ID, why, cost if wrong, by user/agent) | Append-only; supersede, never edit |
| `log/YYYY-MM.md` | Timestamped audit trail: start, change, verify, review, decision, approval, risk, blocker, handoff | Append-only, one line per event |
Specs live in `docs/specs/`, plans in `docs/plans/`, ADRs in `docs/adr/` — STATE links to them, never copies them.

## Tool (stdlib Python; adds timestamps and redacts secrets)
Run from the project root (Claude Code copy: `.claude/skills/session/scripts/memory.py`):
```bash
python .agents/skills/session/scripts/memory.py init        # once per project
python .agents/skills/session/scripts/memory.py log <start|change|verify|review|decision|approval|risk|blocker|handoff|note> "<one line>"
python .agents/skills/session/scripts/memory.py decide "<decision>" --why "<reason>" --cost "<if wrong>" --by user|agent
python .agents/skills/session/scripts/memory.py show --tail 10   # STATE + recent log
```
Below, `memory.py` means this path. Edit `STATE.md` directly with the editor tool.

## When to write (checkpoints)
| Moment | Action |
|---|---|
| Session start | Read `STATE.md` (Claude Code's SessionStart hook injects STATE + last 10 log lines + `git status`; its PreCompact hook logs each compaction), `git log -5`; `log start "<goal>"` |
| User approves spec/plan/risky action | `log approval "<what>, by user"` — approval exists only if recorded |
| A decision is made (by user or you) | `decide ...` |
| A task finishes | tick it in STATE + `log verify "<cmd> -> <result>"` + `log change "<files/commit>"` |
| Review done | `log review "<verdict, open Critical/Important>"` |
| Blocked / question for user | STATE "Open questions" + `log blocker` |
| Before destructive or hard-to-undo ops | checkpoint (see below) + `log risk` |
| Context getting long / before ending | update STATE (next step exact) + `log handoff` |

## Data-loss guard
Before `git reset --hard`, `git clean`, `checkout -- <file>`, branch deletion, force push, bulk delete/move, schema migration or overwriting files you didn't create:
1. Ask the user (AGENTS.md rule 7).
2. Snapshot: commit to a WIP branch, `git stash push -u -m "<why>"`, or copy to a backup folder outside the repo.
3. Log the snapshot location. Only then proceed.
Never delete untracked user files to "clean up".

## Resume (new session / after compaction)
1. Read `docs/ai/STATE.md`, the linked spec/plan, last log entries, `git status`, `git log --oneline -10`.
2. Reconcile: tasks STATE marks done must exist in git; uncommitted changes must be explained. Mismatch → report it, don't guess.
3. Re-run the verification baseline if code moved or the baseline is missing.
4. Never infer an approval that is not recorded. Continue at "Next step".

## Handoff (to a new session or agent)
Update STATE so a fresh agent can continue with zero chat history: exact next step, files touched, commands + results, open questions, suggested skills. Reference artifacts by path; don't duplicate them. No secrets or PII.

## Red flags
"I remember we decided…" without a DECISIONS row · STATE older than the last commit · approvals only in chat · secrets pasted into logs · editing old log lines.
