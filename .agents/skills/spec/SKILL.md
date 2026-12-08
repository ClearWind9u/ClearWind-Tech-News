---
name: spec
description: Clarifies requirements and writes a short spec with acceptance criteria before any code. Use when starting a feature or behavior change, when a request is vague or ambiguous, when edge cases are unknown, or when the user says spec, requirements, brainstorm, grill me, or "what should we build".
---

# Spec — find out what to build before building it

Your belief about what the user wants is thinner than it feels. This skill turns a request into a confirmed, testable spec. It never writes production code.

## Step 1 — Look before you ask
Read what the user pointed at and the code it touches until you can explain how it works today and what the change affects. Never ask what the code or docs already answer. Facts are your job; decisions are the user's.

## Step 2 — Decide if a conversation is needed
- **Everything material is in the request** → restate it in 3–5 lines (what, for whom, why, what changes), propose the design, ask for approval. Go to Step 4.
- **Something material is open** → Step 3.

## Step 3 — Question rounds (design tree)
List open decisions. Each round, ask only the questions whose prerequisites are settled, numbered, each with your recommended answer, worded so "yes" accepts it:

```
Q1 — <title>: <question; options with trade-offs if nameable>
→ Recommended: <answer + one-line reason>
```

Ask only questions whose answer changes what gets built. Cover, as needed: goal and success metric; users and context; scope / non-goals / anti-goals (what would be a failure even if it "works"); inputs, limits, volumes; error and empty states; permissions; existing patterns to follow. Stop when no material decision is left unconfirmed.

If several viable approaches exist, present 2–3 with trade-offs and your pick. Never pick silently.

## Step 4 — Write the spec
Keep it proportional (a small change = 10 lines). Save to `docs/specs/YYYY-MM-DD-<topic>.md` (survives context loss; link it from `docs/ai/STATE.md`). Only a one-task change may keep the spec in the reply.

```markdown
# <Feature>
Goal: <one sentence: outcome + why>
Non-goals: <explicitly out of scope>
Constraints: <stack, versions, perf/security limits, copied verbatim from user/project>
Design: <approach in 3–8 lines; data model / API / UI touched>
Acceptance criteria (each testable):
- [ ] Given <state>, when <action>, then <observable result>
Edge cases: empty, max size, invalid input, duplicate, concurrent, unauthorized, network/DB failure → expected behavior each
Open questions: <none, or listed>
ASSUMPTIONS: <none, or listed for confirmation>
```

## Step 5 — Gate
Get explicit approval of the spec; record it (`session`: `log approval`, decisions via `decide`). Then use the `plan` skill (or `implement` directly if it is a single small task).

## Red flags
- Writing code "to explore" before the spec is approved (a throwaway spike is fine only if the user agrees).
- Acceptance criteria like "works well" or "handles errors" — not testable, rewrite.
- Filling a gap with your own preference instead of asking.
- Asking the user something you could look up.
