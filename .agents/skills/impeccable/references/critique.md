# Critique

Systematic UX and visual design evaluation with heuristic scoring and actionable remedies. Use during UI reviews, design audits, or before major releases.

---

## Heuristic scoring rubric

Score each dimension from 0 to 4:
- **4 (Flawless):** Best-in-class craft, intentional, zero friction or ambiguity.
- **3 (Solid):** Production-ready, clear hierarchy, minor polish opportunities.
- **2 (Adequate):** Usable but generic, noticeable friction, inconsistent spacing or contrast.
- **1 (Weak):** Confusing layout, poor contrast, high cognitive load, generic AI slop.
- **0 (Broken):** Unusable, inaccessible, broken hierarchy or overflow.

### The 5 Dimensions

1. **Hierarchy & Scanability:**
   - Can a user understand what this page is and where to look within 3 seconds?
   - Is there a clear focal point, or are multiple cards and banners screaming for attention?
2. **Cognitive Load:**
   - *Intrinsic:* Is the core concept presented simply?
   - *Extraneous:* Are there unnecessary buttons, repeated labels, visual noise, or clutter?
   - *Germane:* Does the layout help the user build an accurate mental model?
3. **Typography & Rhythm:**
   - Clear scale steps (headings distinctly larger/heavier than body).
   - Line lengths disciplined (65–75ch for body; no single trailing words on headlines).
   - Space above headings strictly greater than space below.
4. **Color & Contrast:**
   - Minimum 4.5:1 for body text, 3:1 for large text/icons.
   - Tinted grays and secondary text (no harsh dead grays on warm surfaces).
   - Accent color used with purpose, not sprayed across borders and icons randomly.
5. **Craft & Finish:**
   - Zero-offset floating halos removed; directional soft shadows used.
   - Browser surfaces themed (focus ring, selection, scrollbar, caret).
   - Full state coverage (hover, active, focus, disabled, loading, empty, error).

---

## Severity classification

- **P0 (Blocker):** Functional block, broken layout, illegible text (contrast < 3:1), broken mobile viewport.
- **P1 (Critical UX):** High cognitive load, ambiguous primary action, misleading affordances, missing error states.
- **P2 (Design Drift):** Inconsistent spacing/radii, AI-slop tropes, unstyled browser defaults, unbuffered typography.
- **P3 (Polish):** Micro-spacing adjustments, transition timing refinement, subtle hover nuances.

---

## Critique report format

```markdown
### Design critique: <Target Surface>

**Overall Score:** X/20 (Mode: Persuade | Operate | Read | Experience)

#### Strengths
- What works well and expresses authentic craft.

#### Key Findings (Ranked by Severity)
- **[P0/P1/P2/P3] <Title>** — `<file:line>` or screen region
  *Problem:* Exact heuristic or visual flaw.
  *Remedy:* Concrete change to apply.

#### Recommended Next Step
- State the highest-impact action to execute next.
```
