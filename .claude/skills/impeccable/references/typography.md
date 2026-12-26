# Typography

Typography carries information hierarchy, reading rhythm, and brand voice. Improve it within the project's established visual identity; do not switch fonts unless explicitly asked.

---

## 1. Scale & Hierarchy

Adopt a consistent modular type scale (e.g., Major Second 1.125 or Minor Third 1.2):
- **Display / Hero:** 36–64px (`text-4xl` to `text-6xl`), tight leading (1.05–1.15), letter-spacing `-0.02em` to `-0.04em`.
- **H1 (Page Title):** 28–36px (`text-3xl`), leading 1.2, semi-bold or bold.
- **H2 (Section Header):** 20–24px (`text-xl` to `text-2xl`), leading 1.25.
- **H3 (Card Title):** 16–18px (`text-base` to `text-lg`), leading 1.35, medium or semi-bold.
- **Body:** 15–16px (`text-base`), leading 1.5–1.6, regular weight.
- **Small / Caption / Tags:** 12–13px (`text-xs` to `text-sm`), leading 1.4, tracking `+0.02em` to `+0.05em` for uppercase.

---

## 2. Measure & Reading Rhythm

- **Optimal line length:** 65–75 characters per line for body copy.
  - Desktop: constrain reading containers to `max-w-2xl` (~672px) or `max-w-prose` (~65ch).
  - Mobile: let text fill width with 16–20px gutter padding.
- **Paragraph spacing:** Use `margin-bottom: 1em` or `space-y-4`. Never double-space with empty `<p></p>` tags.
- **The Heading Space Law:** Vertical space above a heading must be 2.5× to 3× larger than the space below it (e.g. `mt-10 mb-3`). Headings belong visually to the content that follows them, not what precedes them.
- **Headline balance:** Apply `text-wrap: balance` to headings to prevent orphan words (single words hanging alone on the last line).
- **Tabular figures:** Use `tabular-nums` for prices, counters, dates, and tables so numbers align cleanly and do not jitter when changing.

---

## 3. Font Pairing Rules

- **Limit:** Maximum 2 type families per project:
  - Option A: Expressive Display Serif / Script (for headlines) + High-legibility Sans-Serif (for UI & body).
  - Option B: Clean Geometric / Humanist Sans-Serif (with variable weights serving both headlines and body).
- **Language support:** Always check that chosen web fonts include full Vietnamese diacritic ranges (`U+0102-0103, U+0110-0111, U+1EA0-1EF9`) to prevent falling back to system serif for accented letters.
