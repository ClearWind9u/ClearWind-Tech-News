# Harden

Interfaces that only work with perfect, short mock data are not production-ready. Harden the interface against messy inputs, network failures, extreme lengths, and unpredictable real-world user behavior.

---

## The 6 Stress Tests

### 1. Extreme Text & Wrapping
- **Very long strings:** Test with names, titles, and descriptions that are 3× average length (e.g. 50+ characters without spaces, German compound words, long Vietnamese full names).
  - Use `truncate`, `line-clamp-2`, or proper flex shrinking (`min-w-0 flex-1`).
  - Never allow text to break container bounds or push buttons off the screen.
- **Empty / Single character:** Verify layout does not collapse into a 0px sliver when strings are empty or 1 character.

### 2. State Completeness
Every dynamic data container must render 4 distinct states:
1. **Loading state:** Skeleton screen with dimensions matching the loaded content to prevent Cumulative Layout Shift (CLS).
2. **Empty state:** Friendly illustration or icon + clear explanatory message + primary action button to get started.
3. **Error state:** Plain language explaining what went wrong + actionable retry button or fallback contact. Never show raw stack traces or silent white screens.
4. **Success state:** Clear confirmation feedback (toast, badge, or updated status).

### 3. Touch & Precision Boundaries
- Interactive tap target floor: 44×44px on mobile viewports.
- Spacing floor between adjacent tap targets: 8px to prevent mis-clicks.
- Form inputs must have appropriate `inputmode` and `autocomplete` attributes:
  - Numbers/OTP: `inputmode="numeric"`
  - Email: `type="email" autocomplete="email"`
  - Phone: `type="tel" autocomplete="tel"`

### 4. Network Resilience & Latency
- Disable submit buttons immediately upon click to prevent double-submits.
- Provide optimistic UI updates where appropriate, with graceful rollback on failure.
- Ensure pending network requests can be cancelled on unmount to avoid memory leaks.

### 5. Internationalization & Diacritics
- Verify font support for full Unicode, Latin Extended, and Vietnamese tone marks (không bị lỗi font chân phương / tofu).
- Allow container widths to absorb 30% text expansion when localized.
