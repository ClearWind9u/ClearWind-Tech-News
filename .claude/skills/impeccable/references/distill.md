# Distill

Strip an interface to its absolute essence. Remove anything that does not earn its place: redundant elements, repeated information, decorative noise, and cosmetic complexity.

---

## The 4 Distillation Filters

### 1. The Redundancy Filter
- **Repeated copy:** Does a subtitle merely restate the headline in different words? Remove it.
- **Competing actions:** Are there multiple buttons on one card attempting to do the same thing? Consolidate into one clear primary CTA.
- **Unnecessary labels:** Do obvious fields have redundant labels (e.g., "Search:", "User Profile:") when placeholder and context already make it unmistakable?

### 2. The Structural Filter
- **Card-in-card nesting:** Flatten nested boxes. If a container has only one child, eliminate the outer container. Limit nesting to maximum 2 visible box levels.
- **Unnecessary dividers:** Replace hard `<hr>` lines with whitespace rhythm (16px or 24px vertical gap). Dividers are only needed when grouping dissimilar items in dense lists.
- **Extraneous icons:** Remove generic decorative icons on buttons or headers when the text label is already crystal clear.

### 3. The Choice Filter (Hick's Law)
- Count the number of choices presented to the user simultaneously.
- If choices > 5, group into categories or expose advanced options progressively behind an intentional disclosure (`<details>` or modal).
- Highlight the single recommended or default option clearly.

### 4. The Cognitive Load Filter
- **Intrinsic:** Essential difficulty of the task. (Keep as simple as possible).
- **Extraneous:** Mental effort wasted processing confusing UI, noisy backgrounds, or erratic layouts. (Eliminate completely).
- **Germane:** Effort dedicated to processing and understanding the content. (Support with clean typography and visual hierarchy).
