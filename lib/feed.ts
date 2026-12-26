import type { NewsItem } from '../types/news';

/** Stories per page of the feed, the top stories not counted. */
export const PAGE_SIZE = 20;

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
 * Everything the front page shows, newest first: the newest N, the top stories, and the other reports of
 * those stories, so "covered by" links and source counts are right before the full feed is loaded.
 */
export function selectInitialArticles(
  articles: readonly NewsItem[],
  topStories: readonly NewsItem[],
  groups: readonly string[][],
  latestCount = PAGE_SIZE + topStories.length
): NewsItem[] {
  const byDate = mergeFeeds([], articles);
  const onPage = new Set([...byDate.slice(0, latestCount), ...topStories].map((a) => a.id));
  const selected = new Set([...Array.from(onPage), ...groups.filter((group) => group.some((id) => onPage.has(id))).flat()]);
  return byDate.filter((article) => selected.has(article.id)).map(toClientArticle);
}
