---
name: impeccable
description: Design director craft for frontend interfaces — anti-AI-slop floor, design vocabulary (shape, critique, audit, polish, bolder, quieter, distill, harden, typeset), surface modes (persuade, operate, read, experience), and design system tokens (DESIGN.md). Use when designing or redesigning UI, evaluating visual craft, making bland UI bolder or loud UI quieter, or running a dedicated design review.
---

# Impeccable — Design Director Craft & Vocabulary

Equips the agent with the craft, discipline, and vocabulary of an award-winning design director: production-grade code, a clear point of view, deep empathy for the user's context, and zero "AI slop".

The central test: **"If you showed this interface to someone and said 'AI made this,' would they believe you immediately? If yes — restart."**

---

## 1. Core Principles

1. **The brief is sovereign:** Honor pinned aesthetics, eras, fonts, materials, and palettes. Never substitute the user's stated taste with your own default habits.
2. **Finish the job:** Deliver complete, production-ready frontend work with all interactive states, accessibility, and responsive viewports covered.
3. **Refinement preserves; Redesign replaces:**
   - *Refinement* (`polish`, `bolder`, `quieter`, `harden`) preserves incumbent identity, existing copy, and surrounding systems.
   - *Redesign* (`shape`, new visual world) treats the old UI as evidence and anti-reference; updates `DESIGN.md`. Never split the difference into cheap polish on a discarded look.
4. **Scale ambition to the surface mode:** (See [references/modes.md](references/modes.md))
   - **Persuade:** Landing pages, marketing, invitations. Bold, distinct point of view; design *is* the product.
   - **Operate:** Dashboards, tools, settings. Restraint, clarity, scanability, and speed; UI recedes.
   - **Read:** Docs, articles, guides. Typographic rhythm, measure, breathing room.
   - **Experience:** Portfolios, creative showcases. Immersive, sensory impression, delight.

---

## 2. Command Routing

Trigger sub-commands via user intent or explicit `/impeccable <command>` calls:

| Command | Category | Purpose | Reference |
|---|---|---|---|
| `shape [target]` | Build | Discover requirements & craft design blueprint before code | [references/shape.md](references/shape.md) |
| `critique [target]` | Evaluate | Heuristic UX design review with 0–4 scoring | [references/critique.md](references/critique.md) |
| `audit [target]` | Evaluate | Technical quality checks (WCAG a11y, responsive, contrast) | [references/audit.md](references/audit.md) |
| `polish [target]` | Refine | Sub-pixel finish pass, tokens over one-offs, browser finish | [references/polish.md](references/polish.md) |
| `bolder [target]` | Refine | Amplify safe or bland UI with scale, weight, and contrast | [references/bolder.md](references/bolder.md) |
| `quieter [target]` | Refine | Tone down noisy, aggressive, or overstimulating UI | [references/quieter.md](references/quieter.md) |
| `distill [target]` | Refine | Strip clutter, card-in-card nesting, and unnecessary copy | [references/distill.md](references/distill.md) |
| `harden [target]` | Refine | Stress-test with extreme text, empty/error states, latency | [references/harden.md](references/harden.md) |
| `typeset [target]` | Craft | Modular scale, line-height, 65–75ch measure, font pairing | [references/typography.md](references/typography.md) |
| `colorize [target]` | Craft | 60-30-10 palette balance, hue tinting (never dead gray) | [references/color.md](references/color.md) |
| `animate [target]` | Craft | Purposeful micro-interactions, spring curves, reduced-motion | [references/motion.md](references/motion.md) |
| `document` / `extract` | System | Generate `DESIGN.md` or extract tokens from code | [references/design-system.md](references/design-system.md) |

---

## 3. The Craft Floor (Anti-AI-Slop)

Before modifying UI code or declaring work done, verify against [references/craft-floor.md](references/craft-floor.md).

**Absolute bans:**
- No unearned purple/indigo gradients.
- No decorative left-border accent cards without semantic meaning.
- No floating zero-offset colored blur halos.
- No gradient text as default headline decoration.
- No generic 3-stat centered hero blocks.
- No emoji as production icons (use Lucide / Phosphor / Heroicons).
- No ALL-CAPS unearned eyebrow tags on every header.
- No centering everything (left-align natural reading prose).
- No glassmorphism on plain opaque backgrounds.
- Theme browser surfaces: `::selection`, `caret-color`, `tabular-nums`, `:focus-visible`.

---

## 4. Integration with Project Skill Kit

This skill works synergistically with the rest of the `.agents/` kit:

```
[spec / plan] ────────► impeccable shape (design blueprint before code)
     │
     ▼
[implement] ──────────► frontend (stack, tokens, HTML semantics, search.py)
                        + impeccable craft-floor (anti-slop, typography, color, motion)
     │
     ▼
[review] ─────────────► ui-designer agent / impeccable critique (heuristic UX scoring)
                        + impeccable audit (a11y, responsive, contrast)
     │
     ▼
[verify] ─────────────► impeccable polish / harden (Definition of Done evidence)
```

- **`frontend` vs `impeccable`:** `frontend` handles technical execution (framework setup, Tailwind configs, accessibility semantics, and the local `search.py` design database). `impeccable` provides the design leadership, visual modes, craft floor, and aesthetic steering commands (`bolder`, `quieter`, `polish`, `distill`).
- **`spec` & `plan`:** When a feature involves new UI, invoke `shape` to establish the visual blueprint and surface mode before breaking down tasks.
- **`review` & `ui-designer`:** When reviewing frontend diffs, check against the heuristic rubric in `critique.md` and the absolute bans in `craft-floor.md`.
- **`verify`:** Work is only complete when verified across real viewports (mobile 390px, desktop 1440px) with 0 horizontal overflow and high-contrast focus rings.
