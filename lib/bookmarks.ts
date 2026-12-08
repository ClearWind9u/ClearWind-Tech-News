import type { NewsItem } from '../types/news';

export const BOOKMARKS_STORAGE_KEY = 'tech_news_bookmarks';

export type BookmarkSource = Pick<NewsItem, 'id' | 'title_vi' | 'title_en' | 'url' | 'sourceName' | 'publishedAt'>;

/**
 * A saved article keeps its own snapshot, so it stays readable after the article
 * leaves the 250-article window of news.json.
 */
export interface BookmarkEntry extends Partial<Omit<BookmarkSource, 'id'>> {
  id: string;
  savedAt?: string;
}

function toEntry(value: unknown): BookmarkEntry | null {
  if (typeof value === 'string') return value ? { id: value } : null; // legacy format: id only
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.id !== 'string' || !candidate.id) return null;
  const text = (key: string) => (typeof candidate[key] === 'string' ? (candidate[key] as string) : undefined);
  return {
    id: candidate.id,
    title_vi: text('title_vi'),
    title_en: text('title_en'),
    url: text('url'),
    sourceName: text('sourceName'),
    publishedAt: text('publishedAt'),
    savedAt: text('savedAt'),
  };
}

/** Reads localStorage content; accepts the legacy `string[]` format and never throws. */
export function parseStoredBookmarks(raw: string | null): BookmarkEntry[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const seen = new Set<string>();
  const entries: BookmarkEntry[] = [];
  for (const item of parsed) {
    const entry = toEntry(item);
    if (!entry || seen.has(entry.id)) continue;
    seen.add(entry.id);
    entries.push(entry);
  }
  return entries;
}

/** Adds the article when absent, removes it when present. */
export function toggleBookmarkEntry(
  entries: readonly BookmarkEntry[],
  article: BookmarkSource,
  now: Date = new Date()
): BookmarkEntry[] {
  if (entries.some((entry) => entry.id === article.id)) {
    return entries.filter((entry) => entry.id !== article.id);
  }
  const { id, title_vi, title_en, url, sourceName, publishedAt } = article;
  return [...entries, { id, title_vi, title_en, url, sourceName, publishedAt, savedAt: now.toISOString() }];
}

/**
 * Fills snapshots of legacy id-only entries from articles that are still loaded.
 * Returns the same array instance when nothing changed, so callers can skip a write.
 */
export function enrichBookmarkEntries(
  entries: readonly BookmarkEntry[],
  articles: readonly BookmarkSource[]
): BookmarkEntry[] {
  const byId = new Map(articles.map((article) => [article.id, article]));
  let changed = false;
  const result = entries.map((entry) => {
    const article = byId.get(entry.id);
    if (entry.url || !article) return entry;
    changed = true;
    const { title_vi, title_en, url, sourceName, publishedAt } = article;
    return { ...entry, title_vi, title_en, url, sourceName, publishedAt };
  });
  return changed ? result : (entries as BookmarkEntry[]);
}
