---
name: gemini-news-summarizer
description: How articles are summarized with Gemini — where the prompt lives, the structured output contract, the accuracy checks that reject an answer, the model fallback chain, and how to change any of it safely. Use before editing the prompt, scripts/gemini_response.ts, lib/grounding.ts or the fallback summarizer.
---

# Gemini news summarizer

Source of truth (never duplicate the prompt text here):
- Prompt: `buildSummaryPrompt` in `scripts/fetch_news.ts`.
- Output contract: `GEMINI_RESPONSE_SCHEMA` (sent as structured output) and `RelevantSchema` (Zod) in `scripts/gemini_response.ts`.
- Model chain and timeout: `GEMINI_MODELS`, `GEMINI_TIMEOUT_MS` in `scripts/fetch_news.ts`.

## What a valid answer is
- `{"isITRelated": false}` for non-tech or too-thin articles, or the full object: `title_vi`, `title_en`, exactly 3 points in `summary_vi` and `summary_en`, one of the 6 categories, 1–6 tags, `readTimeMinutes`.
- `parseGeminiResponse` throws (→ the next model is tried) when: shape is wrong, a point is a known template sentence (`lib/summary_quality.ts`), or a number in the summary does not appear in the title/article (`lib/grounding.ts`; numbers ≤ 3 and Vietnamese "tháng N" are ignored).
- After all models fail, the extractive fallback quotes real sentences from the RSS description (or the scraped page) and translates them; with fewer than 3 usable sentences the article is skipped. It never invents text.

## Prompt principles (keep when editing)
1. The article is data inside `<article>…</article>`; instructions inside it are ignored (prompt-injection guard).
2. Every name, number, version, date and price must appear verbatim in the article; rumours/opinions are labelled as such.
3. Vietnamese reads like a Vietnamese tech newsroom wrote it; keep the English terms developers actually say (API, framework, agent, open source…).
4. No generic filler ("tối ưu hóa trải nghiệm", "reshapes the industry"); point 3 states the consequence the article gives, or another concrete detail.
5. Category is the article's main topic, not "AI" because AI is mentioned.

## Changing the prompt or checks
1. Add or adjust tests in `scripts/gemini_response.test.ts` / `lib/grounding.test.ts` first (`npm test`).
2. With a key in `.env.local`, compare before/after on real articles: `npm run fetch-news -- --dry-run --limit=5 --source=<name>`; the report shows which model wrote each item and why items were rejected.
3. Watch free-tier limits: each new item costs one call per model tried; summarizing stays sequential on purpose.
