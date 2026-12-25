export const RECENT_SEARCHES_KEY = 'clearwind_recent_searches';
const MAX_RECENT = 6;

/** Reads the stored list; anything unexpected in storage is ignored. */
export function parseRecentSearches(stored: string | null): string[] {
  if (!stored) return [];
  try {
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string' && v.trim() !== '').slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

/** Newest first; repeating a search moves it to the front. */
export function addRecentSearch(recent: readonly string[], query: string): string[] {
  const value = query.trim();
  if (!value) return [...recent];
  return [value, ...recent.filter((v) => v.toLowerCase() !== value.toLowerCase())].slice(0, MAX_RECENT);
}
