import { z } from 'zod';
import { countActiveFilters, toggleValue, type FeedFilters } from './filters';
import { topicKey } from './topics';

export const FOLLOWS_STORAGE_KEY = 'tech_news_follows';
export const MAX_TOPICS = 20;

const FollowsSchema = z.object({ v: z.literal(1), topics: z.array(z.string()), mutedSources: z.array(z.string()) });
/** What the reader follows and hides. Lives in this browser only. */
export type Follows = z.infer<typeof FollowsSchema>;

export const EMPTY_FOLLOWS: Follows = { v: 1, topics: [], mutedSources: [] };

/** Reads localStorage content; anything unexpected gives empty lists. */
export function parseFollows(stored: string | null): Follows {
  if (!stored) return EMPTY_FOLLOWS;
  try {
    const { topics, mutedSources } = FollowsSchema.parse(JSON.parse(stored));
    const keys = topics.map(topicKey);
    return {
      v: 1,
      topics: topics.filter((_, i) => keys[i] !== '' && keys.indexOf(keys[i]) === i).slice(0, MAX_TOPICS),
      mutedSources: Array.from(new Set(mutedSources)),
    };
  } catch {
    return EMPTY_FOLLOWS;
  }
}

const hasTopic = (topics: readonly string[], tag: string) => topics.some((topic) => topicKey(topic) === topicKey(tag));

export const isFollowed = (follows: Follows, tag: string) => hasTopic(follows.topics, tag);

/** Null when the list is full. */
export function toggleTopic(follows: Follows, tag: string): Follows | null {
  if (isFollowed(follows, tag)) return { ...follows, topics: follows.topics.filter((topic) => topicKey(topic) !== topicKey(tag)) };
  return follows.topics.length < MAX_TOPICS ? { ...follows, topics: [...follows.topics, tag] } : null;
}

export const toggleMutedSource = (follows: Follows, source: string): Follows => ({
  ...follows,
  mutedSources: toggleValue(follows.mutedSources, source),
});

/** The feed shows exactly the followed topics; the order of the stories does not matter. */
export function isFollowingFeed(filters: FeedFilters, topics: readonly string[]): boolean {
  return (
    topics.length > 0 &&
    countActiveFilters(filters) === filters.tags.length &&
    filters.tags.every((tag) => hasTopic(topics, tag)) &&
    topics.every((topic) => hasTopic(filters.tags, topic))
  );
}
