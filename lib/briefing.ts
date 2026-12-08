import { isArticleOlderThanDays, type NewsItem } from '../types/news';

const BRIEFING_SIZE = 3;
/** Widen the window until there are enough candidates: 1 day, 2 days, 7 days, then everything. */
const WINDOWS_DAYS = [1, 2, 7] as const;

/** Hottest stories of the most recent window, one per category when possible. */
export function pickDailyBriefing(articles: readonly NewsItem[]): NewsItem[] {
  if (articles.length === 0) return [];

  let candidates: readonly NewsItem[] = articles;
  for (const days of WINDOWS_DAYS) {
    const inWindow = articles.filter((a) => !isArticleOlderThanDays(a.publishedAt, days));
    if (inWindow.length >= BRIEFING_SIZE) {
      candidates = inWindow;
      break;
    }
  }

  const sorted = [...candidates].sort((a, b) => b.hotScore - a.hotScore);
  const picked: NewsItem[] = [];
  const usedCategories = new Set<string>();
  for (const article of sorted) {
    if (picked.length >= BRIEFING_SIZE) break;
    if (!usedCategories.has(article.category)) {
      picked.push(article);
      usedCategories.add(article.category);
    }
  }
  for (const article of sorted) {
    if (picked.length >= BRIEFING_SIZE) break;
    if (!picked.includes(article)) picked.push(article);
  }
  return picked;
}
