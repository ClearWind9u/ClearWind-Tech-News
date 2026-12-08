---
name: rss-crawler-pipeline
description: How the news crawler picks sources and runs (scripts/fetch_news.ts) — verified feeds, how to measure a source, article-text extraction, quality gates, retry rules, CI timeouts and the dry-run commands. Use before touching RSS_FEEDS, scraping, the update_news workflow or any crawler timeout.
---

# RSS crawler pipeline

Source of truth: `RSS_FEEDS`, `ITEMS_PER_RUN`, `RUN_BUDGET_MS` in `scripts/fetch_news.ts`. This skill explains the rules; do not copy the lists elsewhere.

## Sources
- **Vietnam (5 items/run each):** VnExpress Số Hóa, GenK, Zing News Công nghệ, Thanh Niên Công nghệ, Tuổi Trẻ Nhịp Sống Số, Viblo.
- **Global (3 items/run each):** The Verge, TechCrunch, The Register, BleepingComputer, GitHub Blog, Cloudflare Blog. APIs: Hacker News top 5 (score ≥ 50), Dev.to top 5 of the week.
- Dropped for cause: Tinh Tế (forum threads, no extractable text), Ars Technica and InfoQ (HTTP 405 to bots, blurbs under 400 chars; do not try to bypass bot protection), VietNamNet ICT (dead ~19 months).

## Choosing a source: measure text, not just the feed
A feed that parses is not enough. Gemini needs ≥ 400 characters of article text (`MIN_ARTICLE_CHARS`), and most RSS blurbs are 100-200. When the Actions log showed hundreds of "too thin" verdicts, only 42% of candidates had enough text: the page scraper was returning nothing for 6 of 13 sources. Before adding a source:
1. Parse the feed and check posts exist in the last 7 days from a newsroom or official engineering blog (no aggregators/SEO farms).
2. For its 5 newest items compute `max(RSS blurb length, extractArticleText(page).length)`. Keep the source only if ≥ 4 of 5 reach 400.
3. `npm run probe-sources -- --feed=<url>` does step 2 for you (all current feeds plus the candidate); then `npm run fetch-news -- --dry-run --limit=3 --source=<name>` and read the report.
4. Keep ~70% Vietnamese candidates; tune `ITEMS_PER_RUN`. Update this list and the README.

## Per item (`processCandidate`)
dedupe by SHA-256 of the URL, skip ids suppressed in `data/rejected_ids.json` → scrape the page when the RSS blurb < 1200 chars (`scripts/article_text.ts`: `<article>`, then whole page, then forum posts; max 6000 chars; http(s) only, 8 s total timeout, 2 MB cap) → shopping/affiliate posts rejected → title blacklist (`evaluateITRelevance`; keyword score only without a Gemini key) → **text < 400 chars: skipped without calling Gemini** → Gemini (see `gemini-news-summarizer`) → bilingual guards → editorial/junk check → exactly 3 real points → `NewsItemSchema`.

Outcomes: `ok`; `skipped` (a verdict, remembered 7 days); `failed` (our problem: Gemini unavailable, text too short today: one strike, retried on the next runs, 3 strikes then remembered). **Never cache a rejection caused by an outage.** With a key, a Gemini failure never falls back to extractive text; without a key (local dev) the extractive fallback is used.

## Rules that keep CI from hanging (Actions run #362)
- Every outbound call has a timeout that actually aborts the request (`AbortSignal.timeout`, SDK `timeout`). A timer raced against a request leaves the socket open.
- Scripts end through `runMain` (`scripts/run_main.ts`): explicit `process.exit`, hard limit (crawler 26 min, audit 24), Mongo closed, uncaught HTTP-client errors logged instead of killing the run.
- The run budget (17 min) stops new items; one item takes at most ~2 min, so a run ends by itself at about 8-19 min.
- Workflows: crawl step `timeout-minutes: 28`; the commit step runs `if: ${{ !cancelled() }}` so work saved before a failure is still committed; `update_news` and `daily_link_audit` share one concurrency group.
- Reading the log: `[Gemini] <model> ×N; out: <model> (<reason>)` shows pacing and dropped models; "will retry" lines are not data loss.

## Commands
- `npm run fetch-news -- --dry-run [--limit=N] [--source=text]` — summarize and print, never saves.
- `npm run fetch-news -- --list-models` — models this Gemini key can call and which the crawler uses.
- `npm run fetch-news` — real run (CI every 6 h). Unknown flags are an error.
- Local Gemini: `GEMINI_API_KEY=...` in `.env.local`. To test without a key or quota, point `GEMINI_BASE_URL` at a fake server (see `scripts/gemini_client.test.ts`).
