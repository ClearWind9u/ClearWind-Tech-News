# Design system & DESIGN.md

Document, capture, and extract reusable visual tokens into `DESIGN.md` at the project root to ensure all future features and agent iterations remain cohesive.

---

## 1. The DESIGN.md standard

`DESIGN.md` serves as the single source of truth for the project's visual direction. It combines a machine-readable token frontmatter with clear human/agent instructions:

```markdown
---
name: Project Name
description: One-line design identity
tokens:
  colors:
    background: "#0d1f47"
    surface: "#142852"
    primary: "#e3c06a"
    accent: "#b3202e"
    text: "#fffaf0"
    muted: "#8a96b4"
  fonts:
    display: "Yeseva One, Georgia, serif"
    script: "Pinyon Script, cursive"
    body: "Momo Trust Sans, system-ui, sans-serif"
    caps: "Barlow Condensed, sans-serif"
  radii:
    card: "12px"
    button: "9999px"
---

# Visual Design System

## 1. Principles
- What makes this visual identity distinct from any generic SaaS template.

## 2. Color Roles
- Document the functional usage of each hex code.

## 3. Typography Scale & Hierarchy
- Canonical sizes, line heights, and font pairings.

## 4. Spacing & Grid System
- Padding scales, layout containers, and section rhythms.

## 5. Components & Interactive States
- Standard styles for buttons, cards, badges, and modals.
```

---

## 2. Extracting tokens from code

When extracting design tokens from an existing project:
1. Scan CSS variables (`:root`, Tailwind `@theme`, or `tailwind.config.js`).
2. Identify repeating color hexes, font declarations, and border radii in component styles.
3. Group into logical design tokens (surface, text, action, border, status).
4. Replace raw values in component files with the canonical CSS variables or Tailwind utility classes.
5. Record the finalized token set in `DESIGN.md`.
