# Motion

Motion explains state transitions, spatial relationships, and hierarchy. Decoration without functional purpose is animation debt.

---

## 1. Principles of Purposeful Motion

- **One authored moment:** Give the page one signature entrance or choreographed transition (e.g. an unfolding hero or a spinning record when music plays). Do not slap identical fade-in scroll reveals on every single section.
- **Hardware accelerated properties only:** Animate only `transform` (`translate`, `scale`, `rotate`) and `opacity`. Never animate `width`, `height`, `top`, `left`, `margin`, or `padding` as they trigger expensive layout reflows.
- **Duration standards:**
  - Micro-interactions (hover, button press, toggle): **100–200ms**.
  - Small modals, dropdowns, tooltips: **200–250ms**.
  - Large page transitions, drawer slides: **300–400ms**.
  - Any animation exceeding 500ms feels sluggish and frustrates users.

---

## 2. Easing Curves

- **Ease-out (e.g. `cubic-bezier(0.16, 1, 0.3, 1)`):** Standard for entering elements. Starts fast, gently settles into place. Feels snappy and responsive.
- **Ease-in (e.g. `cubic-bezier(0.7, 0, 0.84, 0)`):** Standard for exiting elements. Leaves the stage quickly.
- **Avoid linear easing (`linear`)** for UI transitions—it feels robotic and unnatural (except for continuous rotations like spinners).

---

## 3. Accessibility & Reduced Motion

Always respect user OS settings for reduced motion:

```css
@media (prefers-reduced-motion: reduce) {
  *,
  ::before,
  ::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
Or switch transform animations to a subtle instantaneous opacity crossfade.
