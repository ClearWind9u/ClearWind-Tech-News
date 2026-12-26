import type { NewsItem } from '../types/news';
import { getEffectiveHotScore, type MultiSourceInfo } from './trend_clustering';

const TOP_STORIES_COUNT = 6;
const HOUR_MS = 3_600_000;
/** Widen the window until there are enough candidates: 1 day, 2 days, 7 days, then everything. */
const WINDOWS_HOURS = [24, 48, 24 * 7] as const;

/**
 * Stories that open the front page, lead first. Ranked by engagement plus coverage by several outlets, then by age.
 * An event is shown once, an outlet once while others have news, and the lead has a photo when any of them does.
 */
export function pickTopStories(
  articles: readonly NewsItem[],
  convergence: Map<string, MultiSourceInfo>,
  now = Date.now()
): NewsItem[] {
  const age = (a: NewsItem) => now - Date.parse(a.publishedAt);
  const recent = WINDOWS_HOURS.map((hours) => articles.filter((a) => age(a) <= hours * HOUR_MS)).find((list) => list.length >= TOP_STORIES_COUNT);
  const ranked = [...(recent ?? articles)].sort(
    (a, b) => getEffectiveHotScore(b, convergence) - getEffectiveHotScore(a, convergence) || age(a) - age(b)
  );

  const picked: NewsItem[] = [];
  const shownEvents = new Set<string>();
  const shownSources = new Set<string>();
  for (const allowRepeatedSource of [false, true]) {
    for (const article of ranked) {
      if (picked.length >= TOP_STORIES_COUNT) break;
      if (shownEvents.has(article.id) || (!allowRepeatedSource && shownSources.has(article.sourceName))) continue;
      picked.push(article);
      shownSources.add(article.sourceName);
      for (const id of convergence.get(article.id)?.articleIds ?? [article.id]) shownEvents.add(id);
    }
  }

  const leadIndex = picked.findIndex((a) => a.thumbnailUrl);
  if (leadIndex > 0) picked.unshift(...picked.splice(leadIndex, 1));
  return picked;
}

/** The slot of a story from a muted source goes to the newest visible story that is not on top already. */
export function replaceMutedTop(topStories: NewsItem[], newestVisible: readonly NewsItem[], mutedSources: readonly string[]): NewsItem[] {
  if (mutedSources.length === 0) return topStories;
  const spare = newestVisible.filter((article) => !topStories.some((top) => top.id === article.id));
  return topStories.flatMap((article) => (mutedSources.includes(article.sourceName) ? spare.shift() ?? [] : article));
}
