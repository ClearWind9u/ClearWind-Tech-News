# UI audit checklist

Mark each: ✅ pass · ❌ fail (file:line + fix) · n/a.

## Visual system
- [ ] All colors/spacing/radii/fonts come from tokens; no stray hex or px values
- [ ] One button family (primary/secondary/ghost/destructive), one card style, one radius scale
- [ ] Clear hierarchy: one primary action per screen; heading scale consistent
- [ ] Equal left/right content edges; elements align to the grid
- [ ] Light and dark themes (if supported) both meet contrast

## Content & states
- [ ] Real or realistic content; long names, empty strings and large numbers don't break layout
- [ ] Loading (skeleton, no layout shift) · empty (next action) · error (cause + fix) · success states exist
- [ ] Buttons say verb + object; errors are specific; no lorem ipsum, no fake data presented as real

## Responsive
- [ ] 320/390, 768, 1024, 1440 render without horizontal scroll or overlap
- [ ] Tap targets ≥ 44×44px, ≥ 8px apart; nav usable on mobile
- [ ] Images responsive with reserved aspect ratio

## Accessibility (WCAG 2.2 AA)
- [ ] Text contrast ≥ 4.5:1 (large ≥ 3:1); UI/focus indicators ≥ 3:1
- [ ] Every interactive element reachable and operable by keyboard; focus visible and not hidden under sticky headers
- [ ] Accessible names on icon buttons, inputs, links ("Read more about X", not "Click here")
- [ ] Headings in order; landmarks (`header`, `nav`, `main`, `footer`); skip link on content sites
- [ ] Form errors announced (`aria-describedby`, `role="alert"` for summaries); labels visible
- [ ] Modals trap focus, close on Esc, return focus to trigger
- [ ] `prefers-reduced-motion` disables non-essential motion; nothing auto-moves > 5s without pause
- [ ] Color is never the only carrier of meaning

## Motion & interaction
- [ ] Hover/press/focus feedback on all interactive elements (150–250ms)
- [ ] Only `transform`/`opacity` animated; no scroll-triggered fade on every block
- [ ] Optimistic or immediate feedback for actions; disabled state while submitting; no double submit

## Performance
- [ ] LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1 (Lighthouse on production build)
- [ ] Images AVIF/WebP, lazy below fold; ≤ 2 font families with `font-display: swap`
- [ ] No console errors or warnings
