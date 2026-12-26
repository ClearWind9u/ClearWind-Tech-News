import { normalizeVietnamese } from './search_utils';

/** Fewer stories than this is not a topic yet. */
const MIN_TOPIC_STORIES = 3;

/**
 * Tags that only restate a category or are too generic to filter by. Topic chips skip them so the
 * row shows concrete technologies and companies (Rust, OpenAI, Kubernetes…), not a second category bar.
 */
const GENERIC_TAGS = new Set(
  [
    'ai', 'artificial intelligence', 'machine learning', 'machinelearning', 'ml', 'deep learning',
    'software engineering', 'programming', 'software', 'development', 'backend', 'frontend',
    'cybersecurity', 'security', 'cyber security', 'infosec',
    'devops', 'cloud', 'cloud computing', 'cloud infrastructure',
    'mobile', 'web', 'web development', 'mobile & web',
    'tech', 'technology', 'tech trends', 'techtrends', 'startup', 'startups', 'innovation', 'news',
    'hardware', 'automation', 'algorithms',
  ].map((tag) => tag.toLowerCase())
);

export function isTopicTag(tag: string): boolean {
  return !GENERIC_TAGS.has(tag.trim().toLowerCase());
}

/** Spellings with the same key (Nvidia, NVIDIA) are one topic, as in the tag filter. */
export const topicKey = (tag: string) => normalizeVietnamese(tag).replace(/\s+/g, ' ');

/** Specific tags with enough stories to follow, most used first. */
export function followableTopics(tagLists: ReadonlyArray<readonly string[]>): string[] {
  const topics = new Map<string, { tag: string; count: number }>();
  for (const tags of tagLists) {
    const inStory = new Map(tags.filter(isTopicTag).map((tag) => [topicKey(tag), tag]));
    inStory.forEach((tag, key) => topics.set(key, { tag: topics.get(key)?.tag ?? tag, count: (topics.get(key)?.count ?? 0) + 1 }));
  }
  return Array.from(topics.values())
    .filter(({ count }) => count >= MIN_TOPIC_STORIES)
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .map(({ tag }) => tag);
}

/** Most used specific tags, most frequent first. */
export function topTopics(tagLists: ReadonlyArray<readonly string[]>, limit: number): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const tags of tagLists) {
    for (const tag of tags) if (isTopicTag(tag)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return Array.from(counts, ([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}
