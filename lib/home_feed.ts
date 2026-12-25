import type { NewsItem } from '../types/news';
import type { SortFilter } from './filters';
import { getEffectiveHotScore, type MultiSourceInfo } from './trend_clustering';
import { getPersonalizedRecommendations } from './user_interest_tracker';

export const TICKER_SIZE = 12;
export const TOP_WEEK_SIZE = 5;

const HOUR_MS = 3_600_000;
const WEEK_HOURS = 24 * 7;
/** Same reach as the "any time" filter: older stories are no longer news. */
const TICKER_HOURS = 24 * 30;

const isWithin = (article: NewsItem, hours: number, now: number) =>
  now - new Date(article.publishedAt).getTime() <= hours * HOUR_MS;

export function countRecent(articles: readonly NewsItem[], hours: number, now: number): number {
  return articles.filter((a) => isWithin(a, hours, now)).length;
}

/** Stories with real points or comments at the source, most discussed first. */
export function pickDiscussed(articles: readonly NewsItem[], limit: number, now: number): NewsItem[] {
  const heat = (a: NewsItem) => (a.upvotes ?? 0) + (a.commentsCount ?? 0);
  return articles
    .filter((a) => heat(a) > 0 && isWithin(a, TICKER_HOURS, now))
    .sort((a, b) => heat(b) - heat(a))
    .slice(0, limit);
}

/** Highest ranked stories of the last 7 days that are not already shown elsewhere on the page. */
export function pickTopOfWeek(
  articles: readonly NewsItem[],
  convergence: Map<string, MultiSourceInfo>,
  excludedIds: ReadonlySet<string>,
  limit: number,
  now: number
): NewsItem[] {
  return articles
    .filter((a) => !excludedIds.has(a.id) && isWithin(a, WEEK_HOURS, now))
    .map((article) => ({ article, score: getEffectiveHotScore(article, convergence) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ article }) => article);
}

/** `trending` and `forYou` need signals the search engine does not have; other sorts are already ordered. */
export function orderFeed(articles: NewsItem[], sort: SortFilter, convergence: Map<string, MultiSourceInfo>): NewsItem[] {
  if (sort === 'trending') {
    return [...articles].sort((a, b) => getEffectiveHotScore(b, convergence) - getEffectiveHotScore(a, convergence));
  }
  if (sort === 'forYou') {
    const boost = (a: NewsItem) => 0.25 * Math.max(0, (convergence.get(a.id)?.sourcesCount ?? 1) - 1);
    return getPersonalizedRecommendations(articles, articles.length)
      .sort((a, b) => b.score + boost(b.article) - (a.score + boost(a.article)))
      .map((r) => r.article);
  }
  return articles;
}

/** Page buttons with gaps: 1 … 4 5 6 … 20. */
export function pageWindow(current: number, total: number): Array<number | 'gap-start' | 'gap-end'> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, 'gap-end', total];
  if (current >= total - 3) return [1, 'gap-start', total - 4, total - 3, total - 2, total - 1, total];
  return [1, 'gap-start', current - 1, current, current + 1, 'gap-end', total];
}
