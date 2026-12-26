# Craft floor

Load this before any UI edit or design review. A pinned brief or the committed visual world overrides anything here except a line marked as an **absolute ban**; your own habit does not.

## 1. Verify before declaring done

Every item below is a check on the built, rendered result — not an intention. Verify at the viewports the product ships at (mobile 390px, tablet 768px, desktop 1440px):

- **Contrast:** body and placeholder text ≥ 4.5:1, large text (≥ 18px bold / 24px regular) ≥ 3:1. On colored surfaces tint secondary text from that hue or the foreground; **never pure dead gray**.
- **Depth:** shadows carry a directional light offset (`y > 0`) and a soft blur. A zero-offset colored halo or blurry glow is decoration, not elevation.
- **Spacing:** tight grouping inside components (4–8px), generous separation between sections (24–64px), **strictly more space above a heading than below it**. Read computed values; never eye-ball with arbitrary margins.
- **Typography:** body measure 65–75ch (desktop) or comfortable column (mobile); tracking floor `-0.04em` (never tight letter-spacing on small body text); balanced headings (`text-wrap: balance`); obvious scale and weight steps. Run real copy at every breakpoint and eliminate overflow or awkward wrapping.
- **Motion:** one authored moment that gives identity, not scattered micro-effects on every element and not the same generic fade-in on every section. Exponential ease-out from an already-visible default. Animate `transform` and `opacity`; respect `prefers-reduced-motion`.
- **States:** every interactive element must have hover, focus-visible, active, disabled, loading, error, and empty states designed and styled.
- **Browser surfaces:** theme the elements browsers provide by default — text selection (`::selection`), caret color (`caret-color`), custom scrollbar (where supported), focus rings (`:focus-visible`), underline offset (`text-underline-offset`), and tabular figures (`tabular-nums` for numbers/timers/prices).

---

## 2. Absolute bans (Anti-AI-slop)

These are the immediate hallmarks of uncrafted, generic "AI-generated" UI. Avoid unless the explicit brief demands it:

1. **The default purple/indigo gradient**: Purple-to-blue linear gradients on hero backgrounds, buttons, or border accents.
2. **Left-border accent cards without structural purpose**: Cards decorated with an arbitrary 3px colored left border that encodes no semantic status.
3. **Floating zero-offset colored glows**: Blurred colored shapes positioned randomly behind cards or headings as "modern" filler.
4. **Gradient text as default emphasis**: Making random words in a headline clip to a multi-stop rainbow or pastel gradient.
5. **The generic 3-stat hero block**: Big number + uppercase label + card container repeated 3 times in a centered grid under the hero.
6. **Emoji as production icons**: Using emoji (🚀, ✨, 🔥, 💡) instead of a coherent, stroked SVG icon set (Lucide, Phosphor, Heroicons).
7. **ALL-CAPS unearned eyebrow tags**: Stacking an all-caps, letter-spaced mini tag over every single heading on the page.
8. **Centered everything**: Centering long paragraphs, bullet lists, forms, or data tables instead of left-aligning for natural reading rhythm.
9. **Glassmorphism as a crutch**: `backdrop-blur` with semi-transparent white borders used on opaque or plain backgrounds where blur does nothing.
10. **Fake social proof & stock placeholder personas**: Stock faces, fake 5-star ratings, or generic company logos that convey zero authenticity.
