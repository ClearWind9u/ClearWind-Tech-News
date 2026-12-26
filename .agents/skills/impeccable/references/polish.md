# Polish

Polish is refinement, never concealed redesign. Preserve the incumbent visual world, content, behavior, and everything outside the requested scope. If the foundational concept is wrong, say so and recommend `bolder` or redesign instead of smuggling in a different aesthetic.

---

## The 4 Polish Passes

### Pass 1: System Alignment (Tokens over one-offs)
- Audit hardcoded pixel values (`px`), arbitrary hex codes (`#...`), and inline styles.
- Replace one-off values with established system tokens (spacing scale, typography classes, color variables).
- Synchronize corner radii across sibling elements (e.g., all cards share `rounded-xl`, all chips share `rounded-full`).

### Pass 2: Spacing & Rhythm (Macro to micro)
- Check spacing consistency:
  - Tight internal padding inside cards and controls (8–16px).
  - Consistent gaps in grids and flex rows (12–24px).
  - Generous vertical breathing room between distinct sections (48–80px).
- Enforce the Heading Space Law: margin top must be at least 2.5× larger than margin bottom.
- Align baseline text across parallel columns.

### Pass 3: Interactive Polish & Micro-states
- Verify the tactile feel of every interactive element:
  - **Hover:** subtle lift, slight brightness shift, or border highlight (100–150ms ease-out).
  - **Active:** subtle depression (`scale(0.98)` or inset shadow).
  - **Focus-visible:** high-contrast 2px ring with 2px offset.
  - **Loading:** skeleton shape matching exact dimensions or spinner with reserved space.
  - **Disabled:** lower opacity (`0.5–0.6`), `cursor: not-allowed`, no hover animation triggers.

### Pass 4: Browser Finish (The unseen details)
- **Text selection:** `::selection { background-color: var(--color-accent-soft); color: var(--color-ink); }`
- **Caret color:** `caret-color: var(--color-primary);`
- **Underline offset:** `text-underline-offset: 3px; text-decoration-thickness: 1px;`
- **Tabular figures:** Apply `font-variant-numeric: tabular-nums` to tables, counters, prices, and timestamps so digits do not jump when ticking.
- **Scrollbars:** Style scrollbars cleanly where supported or hide overflow cleanly.
