import { NewsItem, NewsItemSchema } from '../types/news';
import { computeHotScore } from './hot_score';
import { isTemplateSummary } from './summary_quality';

const PICTOGRAPHS = new RegExp('[\\p{Extended_Pictographic}\\u{FE0F}\\u{200D}]', 'gu');

/** Some feeds decorate names ("TÂM DƯƠNG⭐"); the interface shows no emoji. */
function cleanAuthorName(name: string | undefined): string | undefined {
  return name?.replace(PICTOGRAPHS, '').trim() || undefined;
}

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
    articles.push({
      ...parsed.data,
      authorName: cleanAuthorName(parsed.data.authorName),
      hotScore: computeHotScore(parsed.data),
    });
  }
  return articles;
}
