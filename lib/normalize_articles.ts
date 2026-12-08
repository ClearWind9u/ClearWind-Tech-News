import { NewsItem, NewsItemSchema } from '../types/news';
import { computeHotScore } from './hot_score';
import { isTemplateSummary } from './summary_quality';

/**
 * Single gate for every storage backend: schema-validate, drop invalid documents,
 * drop articles whose summary is template filler, and derive fields that must never be trusted
 * from storage (hotScore).
 */
export function normalizeArticles(raw: readonly unknown[]): NewsItem[] {
  const articles: NewsItem[] = [];
  for (const doc of raw) {
    const parsed = NewsItemSchema.safeParse(doc);
    if (!parsed.success) continue;
    if (parsed.data.summary_vi.length !== 3 || parsed.data.summary_en.length !== 3) continue; // INVARIANTS: exactly 3 points
    if (isTemplateSummary([...parsed.data.summary_vi, ...parsed.data.summary_en])) continue;
    articles.push({ ...parsed.data, hotScore: computeHotScore(parsed.data) });
  }
  return articles;
}
