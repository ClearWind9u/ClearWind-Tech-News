---
name: tasteful-modern-uiux
description: >-
  ClearWind's UI system — semantic color tokens, card/list/toolbar patterns, focus and contrast rules, and the anti-"AI look" list. Use before changing any component, page or copy in components/ or app/.
---

# ClearWind UI system

Calm, editorial news reader. Content first; chrome recedes. For general craft (critique, audit, polish) use the `impeccable` and `frontend` skills; this file holds the project-specific decisions.

## 1. Colors: semantic tokens only
Defined as CSS variables in `app/globals.css` (`:root` = dark, `html.light` overrides) and mapped in `tailwind.config.js`.

| Token | Use |
|---|---|
| `bg-canvas` | page background |
| `bg-surface` / `bg-surface-hover` | cards, panels, hover state |
| `bg-subtle` | image placeholders, wells |
| `border-line` / `border-line-strong` | dividers, card borders / hover border |
| `text-body` / `text-muted` / `text-faint` | primary text / secondary / meta (all pass WCAG AA in both themes) |

- Never add hard-coded hex (`dark:bg-[#11141E]`) or `bg-white dark:bg-…` pairs; use the token.
- Tokens are `var()` colors: **opacity modifiers do not work** (`bg-canvas/90` silently renders nothing).
- Accent = emerald for state (unread dot, saved, active). Primary buttons: `bg-emerald-700 hover:bg-emerald-800 text-white` (emerald-500 + white fails contrast).
- Focus ring everywhere: `focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400`.

## 2. Patterns
- **Card** (`NewsCard`): `ArticleMedia` 16:9 frame always (photo resized via `lib/thumbnail.ts`, or a neutral placeholder with the category icon + source) → source · category → title (3 lines) → first summary point (2 lines) → optional "N sources" line → time · read time + icon actions. Title is a `next/link` with a stretched `::after` hit area; plain click opens the in-app reader, modified click opens `/article/[id]`; action buttons sit above it with `relative z-10`.
- **List row** (`NewsRowCompact`): same data, thumbnail variant.
- **Feed controls** (`FeedToolbar`): sort (Mới nhất / Nổi bật / Dành cho bạn) + source select + time select (all / 24h / 7d) + "unread only" toggle. Category chips and topic chips live in `CategoryFilter`. Do not add more filter dimensions without a user request.
- Touch targets ≥ 36px (icon buttons), ≥ 32px (chips). Test at 360px: no horizontal overflow.

## 3. Avoid (reads as AI-generated)
Glassmorphism / `backdrop-blur` on content, decorative gradients and gradient text, glow orbs, dot grids, hover lift/scale on cards, `animate-pulse` on static UI (use `motion-safe:` only for real playback state), uppercase mono letter-spaced labels on Vietnamese text, badges like "#1 Top Lead" / "AI Voice", raw score numbers ("Độ nóng 91/100").

## 4. Copy
Short, plain, both languages via `t.<key>` in `components/BilingualContext.tsx`. Vietnamese reads like a Vietnamese tech site wrote it; keep English IT terms devs actually say (API, framework, agent).
