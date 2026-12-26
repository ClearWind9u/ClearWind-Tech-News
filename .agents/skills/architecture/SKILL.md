---
name: architecture
description: Maps and improves codebase structure — dependency graph and cycles, module boundaries and seams, refactor direction, ADRs. Use when onboarding to unfamiliar code, planning a refactor, designing module interfaces, choosing between architectural options, or recording a decision.
---

# Architecture — deep modules, clean seams, recorded decisions

## A. Map the codebase (read-only)
1. Entry points and stack: manifest files, `README`, `src/` layout, routes, `main`/`index`.
2. Dependency graph (stdlib Python, offline):
   ```bash
   python .agents/skills/architecture/scripts/deps.py <dir> [--mermaid out.md] [--max-edges 80]
   ```
   Prints file/edge counts, **import cycles** (groups of files that import each other), highest fan-in and fan-out; `--mermaid` writes a diagram. Covers JS/TS/Vue/Svelte (relative imports only; `@/` aliases not resolved) and Python (absolute + relative). Tests: `python -m unittest discover -s .agents/skills/architecture/scripts`.
3. Optional, richer tools if the user has installed them (don't install without asking): `codegraph` (`codegraph init`, MCP code graph: callers/callees/impact) or `graphify` (`/graphify .` knowledge graph). Use them for impact analysis before large refactors.
4. Summarize: layers/modules and responsibility (one line each), data flow for the main use case (Mermaid `flowchart` or `sequenceDiagram`), hotspots (cycles, god modules, high fan-in), and risks. Facts from code only; mark inferences.

## B. Design vocabulary (use consistently)
- **Module:** anything with an interface + implementation (function, class, package, service).
- **Interface:** everything a caller must know — types, invariants, error modes, ordering, performance.
- **Deep module:** lots of behavior behind a small interface (good). **Shallow:** interface ≈ implementation (pass-through; usually delete).
- **Seam:** where behavior can be swapped without editing that place; tests live at seams. One adapter = hypothetical seam; two adapters = real seam — don't add a seam until something varies.
- **Deletion test:** imagine deleting the module; if complexity vanishes it was a pass-through, if it reappears in N callers it earns its keep.

## C. Design / refactor
1. State the problem with evidence (cycle, change touching N files, duplicated rule, untestable code).
2. Offer 2–3 options with trade-offs (complexity, migration cost, risk, testability) and a recommendation; the user decides.
3. Prefer changes that make whole branches, layers or modes disappear over ones that move code around. Dependencies point inward (domain ← application ← adapters/infra). Accept dependencies, don't construct them inside business logic.
4. Refactor in safe steps with tests green after each (characterization tests first if coverage is missing). No behavior change mixed with structure change.

## D. Record decisions (ADR)
For decisions that are costly to reverse (framework, DB, auth model, module boundaries), write `docs/adr/NNNN-<title>.md`:
```markdown
# NNNN. <Decision>
Status: Proposed | Accepted | Superseded by NNNN    Date: YYYY-MM-DD
Context: <forces, constraints, facts>
Decision: <what we chose>
Options considered: <A — pros/cons; B — pros/cons>
Consequences: <what gets easier/harder; follow-ups>
```

## Red flags
Refactor without tests · "clean architecture" layers added to a small app that doesn't need them · interfaces with one implementation "for the future" · shared/utils module accumulating feature logic · circular imports ignored.
