# Audit

Systematic technical quality checks across code implementation, accessibility, responsiveness, and performance. Run before releasing UI to production.

---

## Technical Audit Checklist

### 1. Accessibility (WCAG 2.2 AA)
- [ ] **Semantic elements:** Native `<button>`, `<nav>`, `<main>`, `<header>`, `<footer>`, `<aside>`, `<dialog>`. No `div` buttons with `onClick`.
- [ ] **Accessible names:** Every button, icon-only link, and input has an explicit accessible name (`aria-label`, `<label>`, or text child).
- [ ] **Form inputs:** Inputs paired with explicit `<label htmlFor="...">`. Error messages linked via `aria-describedby` and `aria-invalid="true"`.
- [ ] **Focus management:** Visible `:focus-visible` ring present on every focusable element; never removed with `outline: none` without a high-contrast replacement.
- [ ] **Keyboard navigation:** Full tab sequence is logical; modals trap focus and restore focus on close with Escape key.
- [ ] **Color independence:** Information is never conveyed by color alone (always paired with icon, label, or text).
- [ ] **Screen reader announcements:** Dynamic errors or status changes use `aria-live="polite"` or `role="alert"`.

### 2. Responsiveness & Touch
- [ ] **Viewport testing:** Tested and clean at 320px, 375px, 390px, 768px, 1024px, 1440px.
- [ ] **Zero horizontal scroll:** No accidental `overflow-x` across all viewports.
- [ ] **Tap targets:** Interactive elements on mobile are ≥ 44×44px with ≥ 8px spacing between adjacent targets.
- [ ] **Text wrapping:** Headlines wrap cleanly without orphan words (`text-wrap: balance` or `text-wrap: pretty`); no text clipped by fixed container heights.
- [ ] **Touch vs Mouse:** Hover effects do not get stuck on mobile touch devices (`@media (hover: hover)`).

### 3. Contrast & Legibility
- [ ] **Body text:** ≥ 4.5:1 contrast against its immediate background.
- [ ] **Large text / headings:** ≥ 3.0:1 contrast.
- [ ] **UI components & icons:** Borders and status icons ≥ 3.0:1 against adjacent backgrounds.
- [ ] **Placeholder text:** Distinct and legible (≥ 4.5:1), but softer than input value.
- [ ] **Tinted backgrounds:** Text on colored cards uses tinted foreground tokens, never harsh un-tinted gray.

### 4. Motion & Performance
- [ ] **Reduced motion:** `@media (prefers-reduced-motion: reduce)` disables non-essential animations or switches to instant opacity transitions.
- [ ] **Layout stability:** Images, videos, and dynamic embeds have explicit `width`, `height`, or `aspect-ratio` to prevent Cumulative Layout Shift (CLS).
- [ ] **Font loading:** Self-hosted fonts preload only initial critical subset; `font-display: swap` avoids invisible text flashes (FOIT).
- [ ] **Micro-interaction timing:** Interactions respond in 100–250ms with ease-out or spring curves; no sluggish > 400ms transitions for simple clicks.
