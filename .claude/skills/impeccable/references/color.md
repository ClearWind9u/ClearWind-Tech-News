# Color

Color establishes brand recognition, visual hierarchy, and emotional atmosphere. Use color with discipline; rarity gives an accent force.

---

## 1. The 60-30-10 Rule

- **60% Dominant Neutral (Background & Canvas):**
  - Sets the mood. Warm off-white, light cream/ivory, or rich deep navy/slate.
  - Avoid pure `#000000` or sterile `#ffffff` in expressive interfaces.
- **30% Secondary Surface (Cards, Headers, Nav):**
  - Provides elevation and structural structure.
  - Subtle tonal shifts from the 60% background (e.g. 5% lighter or darker).
- **10% Intentional Accent (Primary Action, Key Highlights):**
  - Reserved strictly for conversion, active tabs, and primary actions.
  - If everything is colored, nothing is highlighted.

---

## 2. Tinted Grays & Surfaces

- **Never use pure dead gray:** Avoid neutral `#808080` or desaturated hex on warm or colored surfaces.
- **Hue tinting:** Tint your grays and muted text from the dominant color:
  - On navy/blue backgrounds: use slate or blue-tinted grays (`rgb(200 215 240 / 0.8)`).
  - On warm paper backgrounds: use stone or warm sepia-tinted grays (`#4a443c`, `#7a736a`).
  - This single technique instantly separates professional, hand-crafted design from uncrafted AI prototypes.

---

## 3. Semantic & Accessibility Standards

- **Semantic Roles:**
  - Success: Emerald/Green
  - Warning: Amber/Warm Yellow
  - Danger/Error: Crimson/Ruby
  - Information: Sky/Cerulean
- **Contrast Verification (WCAG AA):**
  - Text on Background: ≥ 4.5:1 (normal text), ≥ 3:1 (large text ≥ 18px bold / 24px regular).
  - Essential UI boundaries and active icons: ≥ 3:1.
  - In dark mode, reduce saturated contrast slightly to prevent eye strain and vibration (e.g. use `#e2e8f0` instead of `#ffffff`).
