/** Stories the reader aims to open per local day. */
export const DAILY_READING_GOAL = 5;
export const READING_GOAL_KEY = 'clearwind_reading_day';

export interface ReadingDay {
  /** Local date, YYYY-MM-DD. */
  day: string;
  /** Distinct stories opened that day. */
  ids: string[];
}

export function localDayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Reads the stored value; anything invalid or from another day starts an empty day. Never throws. */
export function parseReadingDay(raw: string | null, today: string): ReadingDay {
  const empty = { day: today, ids: [] };
  if (!raw) return empty;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return empty;
    const { day, ids } = parsed as Record<string, unknown>;
    if (day !== today || !Array.isArray(ids)) return empty;
    return { day, ids: Array.from(new Set(ids.filter((id): id is string => typeof id === 'string' && id !== ''))) };
  } catch {
    return empty;
  }
}

/** Adds one opened story; the same story counts once per day and a new day starts from zero. */
export function addToReadingDay(current: ReadingDay, id: string, today: string): ReadingDay {
  if (current.day !== today) return { day: today, ids: [id] };
  return current.ids.includes(id) ? current : { day: today, ids: [...current.ids, id] };
}
