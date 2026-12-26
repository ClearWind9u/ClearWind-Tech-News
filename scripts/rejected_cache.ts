import fs from 'fs';

/**
 * Items stay in RSS feeds for days, so without a memory the crawler would pay for the same item every run.
 * But a rejection only counts when it is a real verdict about the article. A failure of ours (Gemini
 * overloaded, page not readable yet) gets a strike and is retried on later runs, up to MAX_STRIKES.
 */
const TTL_DAYS = 7;
export const MAX_STRIKES = 3;

export interface RejectedEntry {
  /** When the last strike was recorded (ISO). */
  at: string;
  strikes: number;
}

export type RejectedCache = Record<string, RejectedEntry>;

/** True when the item should be skipped without any work. */
export function isSuppressed(cache: RejectedCache, id: string): boolean {
  return (cache[id]?.strikes ?? 0) >= MAX_STRIKES;
}

/** A final verdict (not tech news, shopping post…) suppresses at once; anything else adds one strike. */
export function recordRejection(cache: RejectedCache, id: string, now: Date, final: boolean): void {
  const strikes = final ? MAX_STRIKES : Math.min(MAX_STRIKES, (cache[id]?.strikes ?? 0) + 1);
  cache[id] = { at: now.toISOString(), strikes };
}

/** Drops entries older than the TTL (and anything unparseable). */
export function pruneRejected(cache: RejectedCache, now: Date, ttlDays = TTL_DAYS): RejectedCache {
  const cutoff = now.getTime() - ttlDays * 24 * 3600 * 1000;
  const kept: RejectedCache = {};
  for (const [id, entry] of Object.entries(cache)) {
    const time = Date.parse(entry.at);
    if (!Number.isNaN(time) && time >= cutoff) kept[id] = entry;
  }
  return kept;
}

/** Reads the file; a missing or corrupt file means "start fresh". A legacy string value counts as final. */
export function loadRejected(path: string, now: Date): RejectedCache {
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(path, 'utf-8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const cache: RejectedCache = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'string') cache[id] = { at: value, strikes: MAX_STRIKES };
      else if (value && typeof value === 'object') {
        const { at, strikes } = value as Partial<RejectedEntry>;
        if (typeof at === 'string' && typeof strikes === 'number') cache[id] = { at, strikes };
      }
    }
    return pruneRejected(cache, now);
  } catch {
    return {};
  }
}

export function saveRejected(path: string, cache: RejectedCache): void {
  const sorted = Object.fromEntries(Object.entries(cache).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(path, JSON.stringify(sorted, null, 2) + '\n', 'utf-8');
}
