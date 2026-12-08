---
name: frontend
description: Builds and reviews modern, distinctive, accessible frontends — design tokens, typography, layout, responsive, motion, UI states — avoiding generic "AI-made" UI; includes an offline UI/UX search tool. Use for any page, component, design system, dashboard, restyle or UI review.
---

# Frontend — modern, specific, accessible

Brief and project decide; your defaults don't. Where the brief or an existing design system pins a choice, follow it exactly. Where it leaves an axis free, make a deliberate choice for **this** product, not the default you would make for any product.

## 1. Read the context
- **Existing project:** detect stack from `package.json` (react/next/vue/svelte/astro, tailwind, shadcn, UI kit). Reuse existing tokens, components, spacing and patterns — never introduce a parallel system. Never assume a stack.
- **Product:** what it is, who uses it, the page's one primary job, real content (not lorem ipsum). If unknown, propose them and confirm (`spec`).

## 2. Design plan (before code, new pages/systems only)
Write a compact plan and check it against the brief:
- **Color:** 4–6 named hex tokens (background, surface, text, muted, primary, accent) + semantic (success/warn/danger). Contrast ≥ 4.5:1 text, ≥ 3:1 large text/UI.
- **Type:** 1–2 families with clear roles; modular scale (e.g. 12/14/16/20/24/32/48); body 16px+, line-height 1.5, ≤ 75ch line length.
- **Layout:** spacing scale on a 4/8px grid; one container width; ASCII wireframe of key screens; alignment rule.
- **Principle:** the one memorable element; everything else quiet.
Then ask: "would I produce this for any similar prompt?" — revise those parts.

Need data-backed options? Use the local search tool (Section 6). For design direction, craft-floor enforcement, or tuning (bolder/quieter/polish), invoke skill `impeccable`.

## 3. Build rules
- **Tokens first:** CSS variables / Tailwind theme; no raw hex or magic px in components.
- **Components:** small, typed props, composition over config flags; one button family, one card style, one radius scale, one link style; ≤ 2 levels of nested boxes.
- **States for every data view:** loading (skeleton, reserved space), empty (explains + next action), error (what happened + how to fix), success. Disabled ≠ hidden.
- **Forms:** visible labels (not placeholder-only), error under its field + focusable summary, helper text, preserve input on error, correct `type`/`autocomplete`/`inputmode`.
- **Responsive:** mobile-first; test 390 / 768 / 1024 / 1440; no horizontal scroll; tap targets ≥ 44×44px with ≥ 8px gap.
- **Accessibility (WCAG 2.2 AA):** semantic HTML first (`button`, `nav`, `main`, headings in order); every control has an accessible name; visible focus ring never removed; keyboard reachable in logical order; `alt` on meaningful images; color never the only signal; `prefers-reduced-motion` respected; `lang` set.
- **Motion:** purposeful only — respond to user action or one orchestrated entrance. 150–250ms for micro-interactions, ease-out; animate only `transform`/`opacity`; no scroll-jacking, no fade-in on every section.
- **Copy:** user's words, sentence case, buttons = verb + object ("Save changes"), same action name across the flow, errors specific and never apologetic.
- **Performance:** follow `../review/references/performance.md` (Frontend section).

## 4. Anti-"AI-slop" — avoid unless the brief asks for it
Purple/indigo gradients by default · every block a rounded card with the same grey shadow · gradient text / glassmorphism as decoration · emoji as icons (use one SVG icon set: Lucide/Phosphor/Heroicons) · ALL-CAPS eyebrow label over every heading · "01/02/03" markers on non-sequences · one word accented in each headline · generic hero = big number + gradient + 3 stat cards · centered everything · oversized uniform padding · fake testimonials, logos, metrics · stock-photo people passed off as the client's · cream background + serif + terracotta, or near-black + acid-green, as unexamined defaults.

## 5. Verify in a real browser
Run the app; check at 390 and 1440 (Playwright screenshot or browser tool): layout, overflow, focus order by Tab, contrast, reduced motion, console free of errors. Then `review` + `verify`. For a structured audit read `references/ui-checklist.md`.

## 6. Local UI/UX search tool (offline, Python 3, no deps)
Run from the project root with `python` (or `py -3` / `python3`). Claude Code copy: replace `.agents/` with `.claude/`.
```bash
python .agents/skills/frontend/uiux/scripts/search.py "<product> <industry> <keywords>" --design-system --format markdown
python .agents/skills/frontend/uiux/scripts/search.py "<query>" --domain <style|color|typography|ux|landing|product|chart|icons|gsap|react|web|google-fonts> --max-results 3
python .agents/skills/frontend/uiux/scripts/search.py "<query>" --stack <react|nextjs|vue|svelte|astro|html-tailwind|shadcn|nuxtjs|angular|laravel|flutter|react-native|swiftui|...>
```
2–5 meaningful terms, one intent per query; retry once narrower if off-topic. Results are recommendations, never overrides of the user or repo. Full UX rule list: `uiux/references/quick-reference.md`; pre-delivery checklist: `uiux/references/pro-rules.md` (read only when needed).
