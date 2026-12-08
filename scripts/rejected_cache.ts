import fs from 'fs';

/** Items stay in RSS feeds for days; remembering rejections stops paying Gemini to reject them again. */
export const REJECTED_TTL_DAYS = 7;

export type RejectedCache = Record<string, string>; // article id -> ISO time it was rejected

/** Drops entries older than the TTL (and anything unparseable). */
export function pruneRejected(cache: RejectedCache, now: Date, ttlDays = REJECTED_TTL_DAYS): RejectedCache {
  const cutoff = now.getTime() - ttlDays * 24 * 3600 * 1000;
  const kept: RejectedCache = {};
  for (const [id, at] of Object.entries(cache)) {
    const time = Date.parse(at);
    if (!Number.isNaN(time) && time >= cutoff) kept[id] = at;
  }
  return kept;
}

export function loadRejected(path: string, now: Date): RejectedCache {
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(path, 'utf-8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const entries = Object.entries(parsed as Record<string, unknown>).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string'
    );
    return pruneRejected(Object.fromEntries(entries), now);
  } catch {
    return {}; // missing or corrupt file: start fresh
  }
}

export function saveRejected(path: string, cache: RejectedCache): void {
  const sorted = Object.fromEntries(Object.entries(cache).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(path, JSON.stringify(sorted, null, 2) + '\n', 'utf-8');
}
