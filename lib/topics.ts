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
