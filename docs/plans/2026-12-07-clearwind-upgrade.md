# ClearWind Upgrade Plan

> **Status: completed 2026-12-08** (PR #5 and follow-ups). Kept as history; the code and `docs/ai/` are the source of truth. Some details changed during the work (e.g. the feed has 3 sort modes and an unread toggle; the crawler gained a quota-aware model pool).

Goal: make ClearWind trustworthy (real signals, no filler), fast (small home payload), simple (≤3 blocks above the feed) and maintainable (lint, tests, CI).
Spec: review findings in `docs/ai/STATE.md` (2026-12-07) + decisions D-001, D-002 in `docs/ai/DECISIONS.md`.
Stack: Next.js 14.2.35 App Router, React 18, TypeScript 5.7, Tailwind 3.4, Zod 3, tsx; Vercel + GitHub Actions.

Global constraints (from `INVARIANTS.md`):
- Dark/light on every component; 100% bilingual via `t.<key>`; lucide icons only; single ⌘K search; zero login (localStorage); 0đ free tier.
- `summary_vi` / `summary_en` exactly 3 real points; Zod `safeParse` before save **and** render; prefer `??` over `||`.
- Bots push `data/news.json` to `develop` every 6h → `git pull --ff-only` before each phase; never rewrite `develop` history.

Review focus (each covered by a test below): malformed query params; Mongo docs that fail the schema; legacy bookmark format (`string[]`) in localStorage; articles with no usable summary; theme preference absent vs `light`.

Execution: inline, one task at a time. After each task: typecheck + tests + self-review against `review` checklist. After each phase: full checkpoint (lint + typecheck + test + build) and a fresh `code-reviewer` (Phase 3 also `ui-designer`); Critical/Important fixed before the next phase.

---

## Phase 0 — Tooling first (enables test-first for everything else)

### Task 0: Vitest + ESLint + scripts
Files: modify `package.json`; create `vitest.config.ts`, `.eslintrc.json`
- [ ] Add devDeps `vitest`, `eslint@8`, `eslint-config-next@14.2.35`; scripts `test` (`vitest run`), `typecheck` (`tsc --noEmit`), `lint` (`next lint`)
- [ ] `.eslintrc.json` extends `next/core-web-vitals`; fix or justify every existing error (warnings listed, not mass-disabled)
- [ ] Run `npm run lint && npm run typecheck && npm test` → all exit 0
Acceptance: quality commands exist and pass.

## Phase 1 — Correctness & trust

### Task 1: Deterministic `hotScore` from real signals
Files: create `lib/hot_score.ts`, `lib/hot_score.test.ts`; modify `lib/db.ts`, `scripts/fetch_news.ts`
Interfaces: produces `computeHotScore(a: Pick<NewsItem,'upvotes'|'commentsCount'|'sourceName'>): number` (integer 1–100) and `normalizeArticles(raw: unknown[]): NewsItem[]` (Zod-validated, score recomputed).
- [ ] Tests: engagement-free RSS item → 50; HN 400 pts/150 comments > HN 60 pts; result always integer in [1,100]; same input → same output (no randomness)
- [ ] Implement: base 50 + log-scaled engagement (`upvotes + 2*comments`), capped at 99; no `Math.random`
- [ ] `getNewsDatabase` passes every source (Mongo/KV/Gist/local) through `normalizeArticles` (Mongo docs currently skip Zod)
- [ ] Pipeline uses `computeHotScore`; prompt no longer asks Gemini for `hotScore`
Acceptance: "Trending" order reflects engagement + multi-source boost (`getEffectiveHotScore`), not dice.

### Task 2: No template-filler summaries
Files: create `lib/summary_quality.ts` (+ test); modify `scripts/it_translator.ts`, `scripts/fetch_news.ts`, `lib/db.ts`
Interfaces: produces `isTemplateSummary(points: string[]): boolean`.
- [ ] Tests: the 6 known filler templates (VI+EN) → true; real summaries from `data/news.json` → false
- [ ] `generateTechnicalTakeawaysAsync` returns `null` instead of inventing filler when the source has < 3 real sentences; callers skip the article (keeps the "exactly 3 real points" invariant)
- [ ] Delete hard-coded `CURATED_ARTICLES` / `getCuratedArticle` (~680 lines of hand-written summaries for old articles) and `CATEGORY_TECH_INSIGHTS*` templates
- [ ] `normalizeArticles` drops already-stored articles whose summary is filler (21 today)
Acceptance: no article on the site shows a template sentence.

### Task 3: Gemini prompt — natural Vietnamese, concrete points
Files: modify `scripts/fetch_news.ts` (prompt + startup log)
- [ ] Keep English IT terms Vietnamese devs actually use (AI, data lake, context layer, framework, API…); translate the sentence around them
- [ ] Each point must state a fact present in the source (who/what/number/mechanism); ban generic closers ("tối ưu hóa trải nghiệm", "nâng cao hiệu suất", "định hình xu hướng")
- [ ] Fix the stale model-chain log line
Acceptance: prompt text reviewed; one dry run with `GEMINI_API_KEY` if available locally (else reported as skipped).

### Task 4: API hardening
Files: create `lib/query_params.ts` (+ test); modify `app/api/news/route.ts`, `app/api/tts/route.ts`
Interfaces: produces `parsePositiveInt(value: string | null, fallback: number, max: number): number`.
- [ ] Tests: `null`, `'abc'`, `'-3'`, `'1e9'`, `'7'` → fallback / clamp / 7
- [ ] `/api/news`: use it; drop `month`, `readTime`, `hotScore` params (D-001); generic 500 message, details only in server log
- [ ] `/api/tts`: reject requests whose `Origin`/`Referer` host is not the site host (stops third-party hot-linking); generic error body
Acceptance: `/api/news?page=abc` returns page 1, never NaN.

### Task 5: Bookmarks survive the 250-article window
Files: create `lib/bookmarks.ts` (+ test); modify `components/BilingualContext.tsx`, `components/BookmarkDrawer.tsx`, `components/NewsAppClient.tsx`
Interfaces: `type BookmarkEntry = { id; title_vi; title_en; url; sourceName; publishedAt; savedAt }`; `parseStoredBookmarks(raw: string | null): BookmarkEntry[]` (accepts legacy `string[]`).
- [ ] Tests: legacy id array → entries with `id` only kept; corrupt JSON → `[]`; duplicates removed
- [ ] Save a snapshot on bookmark; drawer renders snapshots, opens the in-app modal when the article is still loaded, otherwise the original URL
- [ ] Remove `cleanupStaleBookmarks`
Acceptance: an article that left `news.json` still appears in Saved.

### Task 6: Ops & docs truth
Files: delete `.github/workflows/auto_sync_develop_to_main.yml`; modify `app/api/rss/route.ts`, `vercel.json`, `next.config.mjs`, `.agents/mcp_config.json`, `README.md`
- [ ] D-002: remove auto-sync (force-push) workflow
- [ ] RSS: drop invented `managingEditor` email; `<author>` → `<dc:creator>`
- [ ] Remove dead `/data/news.json` header and deprecated `X-XSS-Protection`; keep one header source (`next.config.mjs`)
- [ ] Remove the non-existent Postgres MCP server
- [ ] README: remove `clean-db`, `data/archive/`, `search-index.json`, "không xóa tin cũ"; state the 250-article window
Acceptance: docs match code; checkpoint + `code-reviewer` on Phase 1 diff.

## Phase 2 — Performance & SEO

### Task 7: Slim home payload
Files: create `lib/feed.ts` (+ test), `app/api/article/[id]/route.ts`; modify `app/page.tsx`, `components/NewsAppClient.tsx`, `components/NewsDetailModal.tsx`, `components/SpotlightSearchModal.tsx`, card components
Interfaces: `type FeedItem` = NewsItem minus `summary_*`, `contentSnippet`, `originalTitle`, `authorAvatar`, plus `lead_vi`, `lead_en` (first summary point); `toFeedItem(a: NewsItem): FeedItem`.
- [ ] Test: `toFeedItem` keeps every field the cards/search/filters read; drops the heavy ones
- [ ] Home sends `FeedItem[]`; modal fetches full article from `/api/article/[id]` (cached, `revalidate`), with loading + error state
- [ ] Measure `.next/server/app/index.html` before/after (baseline 721 KB) → target ≤ 350 KB
Acceptance: size target met; modal still shows 3 points in both languages.

### Task 8: No theme flash, real tokens
Files: modify `app/layout.tsx`, `tailwind.config.js`, `app/globals.css`, `components/BilingualContext.tsx`
- [ ] Inline `<script>` in `<head>` sets `dark`/`light` class before paint (stored value, else `prefers-color-scheme`)
- [ ] Define the missing `bg-canvas` / `text-body` as Tailwind colors backed by the existing CSS variables
Acceptance: reload in light mode shows no dark flash.

### Task 9: SEO
Files: create `lib/site.ts` (`SITE_URL` from `NEXT_PUBLIC_SITE_URL` with current default); modify `app/sitemap.ts`, `app/layout.tsx`, `app/page.tsx`, `app/article/[id]/page.tsx`, `app/api/rss/route.ts`, `app/robots.ts`
- [ ] Sitemap includes every `/article/[id]` with `lastModified = publishedAt`
- [ ] One `SITE_URL` everywhere (no hard-coded domain); home JSON-LD points to our article pages
Acceptance: `/sitemap.xml` lists 1 + 6 + N URLs.

### Task 10: Remove fake loading
Files: modify `components/NewsAppClient.tsx`
- [ ] Delete the 280 ms `isLoading` timer; skeleton only while a real fetch is pending
Acceptance: filters switch instantly; checkpoint + `code-reviewer` on Phase 2 diff.

## Phase 3 — UI/UX (skills: `impeccable`, `frontend`)

### Task 11: Fewer filters (D-001)
Files: modify `components/CategoryFilter.tsx`, `components/NewsAppClient.tsx`, `components/BilingualContext.tsx`, `types/news.ts`, `lib/db.ts`
- [ ] Remove month, read-time and hot filters (state, URL params, labels, `getArchiveManifest`/`getArchiveMonth` if unused)
- [ ] Keep: category, origin, time range, tag, sort tabs, ⌘K search

### Task 12: Tech Radar → topic chips
Files: create `components/TopicChips.tsx`; delete `components/TechRadarWidget.tsx` (+ `lib/tech_radar_engine.ts`, `TrendingTicker.tsx` if unused)
- [ ] One horizontal row of the top tags (counts), selecting = tag filter

### Task 13: Audio as one action
Files: modify `components/NewsAppClient.tsx`
- [ ] Replace the gradient banner with a "Nghe" button in the feed toolbar (plays filtered list; shows queue count when the personal queue is non-empty)

### Task 14: Visual cleanup & accessibility
Files: `components/*.tsx`, `app/article/[id]/page.tsx`, `tailwind.config.js`
- [ ] Hard-coded hex → semantic tokens (`canvas`, `surface`, `surface-2`, `line`, `ink`, `muted`)
- [ ] Remove decorative gradients, glow orbs, dot grids, `animate-pulse` on static UI; no-thumbnail cards get a quiet category label instead of the faux-tech placeholder
- [ ] Cards: real `<button>`/link semantics, visible focus ring; shortcut pill hidden on touch (`hidden md:flex`)
- [ ] Copy: drop "AI Voice 0đ", "Real-time … pulse", "pts avg"; short plain labels in both languages
Acceptance: `ui-designer` audit (light + dark, 360px + desktop) has no Critical/Important; checkpoint.

## Phase 4 — Tooling, security, docs

### Task 15: CI on every PR/push to `develop`
Files: create `.github/workflows/ci.yml` (typecheck, lint, test, build; `[skip ci]` bot commits excluded)

### Task 16: Patch Next.js critical advisory
Files: `package.json`, `package-lock.json`, any API-break sites
- [ ] Snapshot (WIP commit) first. Upgrade to the patched major the audit names (next 16 / React 19 / eslint-config-next matching; `params` become async); rerun full checkpoint; `npm audit --omit=dev` shows no critical
- [ ] If the upgrade breaks something that cannot be fixed cleanly in this task, stop and report (rollback = the WIP commit)

### Task 17: Docs & invariants sync
Files: `README.md`, `INVARIANTS.md` (only lines changed by D-001/D-002 and the hot-score rule), `AGENTS.md` §9, `docs/ai/STATE.md`; mark `task_on_progress.md` / `architecture.md` as superseded
- [ ] Final `code-reviewer` + `security-auditor` on the full diff; `verify` Definition of Done

## Self-review
- Every finding in STATE maps to a task (P0 → T1,T2,T5,T6; P1 → T4,T7–T9,T16; P2 → T0,T11–T15).
- Names used across tasks: `computeHotScore`, `normalizeArticles`, `isTemplateSummary`, `parsePositiveInt`, `BookmarkEntry`, `toFeedItem`, `FeedItem`, `SITE_URL` — consistent.
- Risky items first within phases; the only major upgrade (T16) is isolated behind a snapshot.
