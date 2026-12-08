---
name: rss-crawler-pipeline
description: How the news crawler picks sources and runs (scripts/fetch_news.ts) — current verified feeds, how to add or drop a source, quality gates, dry-run commands. Use before touching RSS_FEEDS, scraping, or the update_news workflow.
---

# RSS crawler pipeline

Source of truth: `RSS_FEEDS` and `ITEMS_PER_RUN` in `scripts/fetch_news.ts`. Do not copy the list elsewhere; this skill explains the rules.

## Sources (verified 2026-12-08)
- **Vietnam (5 items/run each):** VnExpress Số Hóa, GenK, Tinh Tế, Thanh Niên Công nghệ, Tuổi Trẻ Nhịp Sống Số, Viblo.
- **Global (3 items/run each):** The Verge, Ars Technica (main feed), TechCrunch, InfoQ, BleepingComputer, GitHub Blog.
- **APIs:** Hacker News top 5 (score ≥ 50), Dev.to top 5 of the week.
- Removed: VietNamNet ICT (no post for ~19 months), Ars technology-lab (≈2 posts/week). Rejected candidates: Dân trí, ICTVietnam (404), TopDev (403).

## Adding or dropping a source
1. Measure, don't guess: parse the feed and check it returns items, has posts in the last 7 days, and comes from a newsroom or an official engineering blog (no aggregators, no SEO farms).
2. Run `npm run fetch-news -- --dry-run --limit=3 --source=<name>` and read the report (titles, 3 points, category, which model wrote it, rejections).
3. Keep roughly 70% Vietnamese sources (INVARIANTS / README); tune `ITEMS_PER_RUN`, not ad-hoc slicing.
4. Update this list and README.

## Pipeline per item (`processCandidate`)
dedupe by SHA-256 of the URL → scrape the page when the RSS snippet < 1200 chars (max 6000 chars, boilerplate paragraphs dropped by `scripts/content_filters.ts`) → shopping/affiliate posts rejected → title blacklist (`evaluateITRelevance`; keyword score only when there is no Gemini key) → Gemini (see `gemini-news-summarizer`) or extractive fallback → bilingual guards → editorial/junk check → exactly 3 real points (`hasPublishableSummaries`) → `NewsItemSchema`.

## Commands
- `npm run fetch-news -- --dry-run [--limit=N] [--source=text]` — summarize and print, never saves.
- `npm run fetch-news -- --list-models` — models this Gemini key can call and which ones the crawler uses.
- `npm run fetch-news` — real run (CI does this every 6 h via `.github/workflows/update_news.yml`, 30-min timeout).
- Local Gemini: put `GEMINI_API_KEY=...` in `.env.local` (loaded before `.env`).
