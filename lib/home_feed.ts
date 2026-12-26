import type { NewsItem } from '../types/news';
import { countActiveFilters, type FeedFilters, type SortFilter } from './filters';
import { getEffectiveHotScore, type MultiSourceInfo } from './trend_clustering';

/** Newest first, nothing filtered: the front page and its older pages. */
export function isPlainFeed(filters: FeedFilters): boolean {
  return countActiveFilters(filters) === 0 && filters.sort === 'latest';
}

/** The first plain page is complete in the server payload unless sources are muted; everything else needs all stories. */
export function needsFullFeed(filters: FeedFilters, page: number, isPanelOpen: boolean, hasMutedSources = false): boolean {
  return isPanelOpen || hasMutedSources || page > 1 || !isPlainFeed(filters);
}

/** `trending` needs signals the search engine does not have; other sorts are already ordered. */
export function orderFeed(articles: NewsItem[], sort: SortFilter, convergence: Map<string, MultiSourceInfo>): NewsItem[] {
  if (sort !== 'trending') return articles;
  return [...articles].sort((a, b) => getEffectiveHotScore(b, convergence) - getEffectiveHotScore(a, convergence));
}

/** Page buttons with gaps: 1 … 4 5 6 … 20. */
export function pageWindow(current: number, total: number): Array<number | 'gap-start' | 'gap-end'> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, 'gap-end', total];
  if (current >= total - 3) return [1, 'gap-start', total - 4, total - 3, total - 2, total - 1, total];
  return [1, 'gap-start', current - 1, current, current + 1, 'gap-end', total];
}
