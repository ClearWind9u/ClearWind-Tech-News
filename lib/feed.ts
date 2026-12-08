import type { NewsItem } from '../types/news';
import { pickDailyBriefing } from './briefing';

/** Articles rendered on the server for the first paint; the rest arrive from /api/feed. */
const INITIAL_LATEST_COUNT = 24;

/** Merges the full feed with the first-paint subset; a newer copy of the same id wins, newest first. */
export function mergeFeeds(initial: readonly NewsItem[], fetched: readonly NewsItem[]): NewsItem[] {
  const byId = new Map<string, NewsItem>();
  for (const article of fetched) byId.set(article.id, article);
  for (const article of initial) if (!byId.has(article.id)) byId.set(article.id, article);
  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

/** Drops fields the browser never reads (raw snippet, author avatar). */
export function toClientArticle(article: NewsItem): NewsItem {
  const { contentSnippet: _snippet, authorAvatar: _avatar, ...rest } = article;
  return rest;
}

/**
 * Newest N plus today's briefing stories (deduplicated), newest first. Including the briefing
 * picks means the widget shows the same stories before and after the full feed loads.
 */
export function selectInitialArticles(
  articles: readonly NewsItem[],
  latestCount = INITIAL_LATEST_COUNT
): NewsItem[] {
  const byDate = [...articles].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
  const selected = new Set([...byDate.slice(0, latestCount), ...pickDailyBriefing(articles)].map((a) => a.id));
  return byDate.filter((article) => selected.has(article.id)).map(toClientArticle);
}
