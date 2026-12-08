# Project state
> Living snapshot for the next session. Keep it under ~80 lines; overwrite stale lines, history goes to log/.
Last updated: 2026-12-08

## Goal
Upgrade ClearWind Tech News to be cleaner, faster, more trustworthy and easier to use, working under the agent kit (AGENTS.md + .agents/).

## Active artifacts
- Plan: docs/plans/2026-12-07-clearwind-upgrade.md (Tasks 0-17)
- Decisions: D-001 (merge/remove secondary features), D-002 (weekly deploy), D-003 (Next 15.5.29, React 18)
- Branch: develop. ALL CHANGES UNCOMMITTED (user has not asked to commit).
- Pre-upgrade snapshot: scratchpad backup-pre-next15.tar (session-local, temporary)

## Progress
- [x] Phase 0 tooling (Vitest, ESLint, scripts)
- [x] Phase 1 trust: hot_score, normalize_articles, summary_quality, prompt, API hardening, bookmark snapshots, ops/docs — reviewed, fixed
- [x] Phase 2 perf/SEO: /api/feed + subset first paint, theme script, SITE_URL, sitemap articles — reviewed, fixed
- [x] Phase 3 UI: filter bar, topic chips, toolbar, cards/rows, navbar, footer, briefing, article page, 404/error — code + ui-designer reviewed, fixed
- [x] Phase 4: CI workflow, Next 15.5.29, docs/invariants
- [x] Round 2 (user feedback): card media + thumbnail resizing, simpler sort (FeedToolbar), dead code/comments/obsolete skills removed
Next step: user reviews the diff in the browser (`npm run dev`), then decides on commit (suggest 4-5 Conventional Commits by phase on a feature branch → PR into develop).

## Verification baseline
tsc pass · lint 0 errors / 5 old hook warnings · vitest 55 pass · next build pass (237 pages) · home HTML ~213 KB (was 721 KB) · Playwright 360/1440 both themes (2026-12-08)

## Open questions / follow-ups
- Not redone visually: NewsDetailModal, DailyBriefingPlayer, SpotlightSearchModal, ShortcutsModal (quiet sweep only; still many `lang === 'vi' ?` strings).
- Article page /article/[id] labels are VI-only (server-rendered, pre-existing).
- Crawler not run with Gemini (no GEMINI_API_KEY locally): new prompt + publish gate unverified end-to-end; watch the next update_news run (fewer but cleaner articles expected).
- npm audit: postcss (via next, build-time) and zod<4.6.6 (own data only) remain; zod 4 is a major upgrade.
- Mobile 360: briefing widget pushes the feed below the fold (collapsible); consider default-collapsed on small screens.
- Installer refuses targets nested in the kit folder (NewTech inside Tuhoc) — kit issue.

## Risks / do-not-touch
- Bots push data/news.json to develop every 6h: pull --ff-only before committing; never rewrite develop history.
- .claude/skills|agents|commands are generated: edit .agents/ then run .agents/scripts/sync-claude.ps1 -Root .
