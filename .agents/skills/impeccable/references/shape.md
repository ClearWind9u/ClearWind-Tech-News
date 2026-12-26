# Shape

Discover what should be made and how it should work, then produce a confirmed design blueprint before writing code. Use during the `spec` or `plan` phase of any new UI work.

---

## Phase 1: Discovery interview

Do not jump straight into code or choose arbitrary visual themes without understanding the surface.

### Interview principles
- Ask 2–3 targeted questions per round when requirements are ambiguous.
- Propose your recommended answer alongside each question to minimize friction.
- Assert the likely user intent and invite correction rather than dumping open-ended questionnaires.

### Core questions to settle
1. **Mode & Job:** Which mode is this surface? (Persuade, Operate, Read, Experience) What is the single primary action a successful visitor takes?
2. **Audience & Context:** Who is using this, under what conditions (mobile on-the-go, desktop deep work, ambient display), and what is their emotional state (urgent, curious, skeptical, celebratory)?
3. **Identity & Constraints:** Does an existing design system or `DESIGN.md` exist? Are fonts, colors, or brand tokens fixed or open?

---

## Phase 2: Design blueprint

Synthesize the answers into a compact markdown blueprint with 5 core decisions:

1. **Surface Mode:** Persuade / Operate / Read / Experience.
2. **Color Palette:**
   - Background & Surface (tinted, not sterile white or dead gray).
   - Text & Muted (contrast-verified).
   - Primary Action & Accent (reserved for focus and conversion).
   - Semantic roles (Success, Warning, Danger, Info).
3. **Typography Pair:**
   - Heading font + Body font with role definitions and modular scale.
4. **Signature Element:**
   - The *one* memorable visual or interactive element (e.g. an arch frame, a wax seal, a tactile dial, a live graph). Everything else stays quiet and supports it.
5. **Key Screen Wireframe:**
   - ASCII layout or bullet structure of key components from top to bottom.
