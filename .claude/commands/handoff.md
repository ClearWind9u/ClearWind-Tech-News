---
description: Checkpoint the session into durable memory so a fresh session or another agent can continue with zero chat history.
---

Input: $ARGUMENTS (optional: what the next session will focus on).

1. Run the verification baseline now (tests at least); note results.
2. Update `docs/ai/STATE.md`: goal, artifact links, task checklist, **exact next step**, files changed and whether committed, verification baseline (command → result), open questions, approvals pending, risks, suggested skills/workflow for the next session (tailored to the input).
3. Every decision made this session exists in `DECISIONS.md`; every user approval exists in the log. Add missing ones.
4. `log handoff "<one-line summary; next: ...>"`.
5. Check for secrets/PII in what you wrote (the tool redacts log lines; STATE you edit by hand).
6. Tell the user (Vietnamese): what was saved, uncommitted changes (if any), and how to resume (`/resume`).
