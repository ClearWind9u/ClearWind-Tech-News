import { z } from 'zod';
import type { NewsItem } from '../types/news';

export const VISIT_STORAGE_KEY = 'tech_news_visit';
/** Away for longer than this: the next activity starts a new visit. */
const AWAY_MS = 30 * 60_000;

const IsoDate = z.string().refine((value) => !Number.isNaN(Date.parse(value)));
const VisitSchema = z.object({
  v: z.literal(1),
  /** Stories newer than this are new in the current visit. */
  marker: IsoDate,
  /** Newest story shown so far; the marker of the next visit. */
  latest: IsoDate,
  lastActiveAt: IsoDate,
});
export type Visit = z.infer<typeof VisitSchema>;

export type DatedStory = Pick<NewsItem, 'publishedAt' | 'sourceName'>;

/** Reads localStorage content; corrupt or future values count as no visit. */
export function parseVisit(stored: string | null, now: number): Visit | null {
  if (!stored) return null;
  try {
    const visit = VisitSchema.parse(JSON.parse(stored));
    return [visit.marker, visit.latest, visit.lastActiveAt].every((date) => Date.parse(date) <= now) ? visit : null;
  } catch {
    return null;
  }
}

/** Newest readable date that is not in the future. */
export function newestDate(stories: ReadonlyArray<Pick<NewsItem, 'publishedAt'>>, now: number): string | null {
  const times = stories.map((story) => Date.parse(story.publishedAt)).filter((time) => time <= now);
  return times.length > 0 ? new Date(Math.max(...times)).toISOString() : null;
}

/** Any activity. `newestShown` only when the reader sees the list of latest stories. */
export function recordVisit(visit: Visit | null, now: number, newestShown: string | null = null): Visit | null {
  const lastActiveAt = new Date(now).toISOString();
  if (!visit) return newestShown === null ? null : { v: 1, marker: newestShown, latest: newestShown, lastActiveAt };
  const isNewVisit = now - Date.parse(visit.lastActiveAt) > AWAY_MS;
  const isNewer = newestShown !== null && Date.parse(newestShown) > Date.parse(visit.latest);
  return { v: 1, marker: isNewVisit ? visit.latest : visit.marker, latest: isNewer ? newestShown : visit.latest, lastActiveAt };
}

/** The reader was here until now, so time spent on the page does not count as time away. */
export const leaveVisit = (visit: Visit, now: number): Visit => ({ ...visit, lastActiveAt: new Date(now).toISOString() });

export interface ReadMarker {
  newCount: number;
  /** The label goes under this story. Missing when that place is not in `feed`. */
  lastNewId?: string;
}

/**
 * Where the last visit ended. `known` holds the newest visible stories, top stories included; `feed` is the
 * list the label goes in, without them. Until everything is loaded `feed` may lack stories that `known` has.
 */
export function findReadMarker(
  marker: string | null,
  known: readonly DatedStory[],
  feed: ReadonlyArray<DatedStory & Pick<NewsItem, 'id'>>,
  topStories: readonly DatedStory[],
  now: number
): ReadMarker {
  const since = Date.parse(marker ?? '');
  const isNew = ({ publishedAt }: DatedStory) => Date.parse(publishedAt) > since && Date.parse(publishedAt) <= now;
  const newCount = known.filter(isNew).length;
  if (newCount === 0) return { newCount };
  const hasSeen = known.some((story) => Date.parse(story.publishedAt) <= since);
  const newInFeed = newCount - topStories.filter(isNew).length;
  return { newCount, lastNewId: hasSeen ? feed.filter(isNew)[newInFeed - 1]?.id : undefined };
}
