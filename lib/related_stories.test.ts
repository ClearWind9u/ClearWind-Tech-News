import { expect, test } from 'vitest';
import type { NewsItem } from '../types/news';
import { pickRelated } from './related_stories';

const story = (id: string, category: string, tags: string[], day: number) =>
  ({ id, category, tags, publishedAt: `2026-12-${day}T00:00:00Z` }) as NewsItem;

const current = story('now', 'Cybersecurity', ['Redis', 'Security'], 20);
const ids = (stories: NewsItem[], limit = 5) => pickRelated(current, stories, limit).map((s) => s.id);

test('shared topics come first, then the newest of the category', () => {
  const stories = [
    current,
    story('older', 'Cybersecurity', [], 11),
    story('newer', 'Cybersecurity', [], 19),
    story('topic', 'DevOps & Cloud', ['redis'], 10),
  ];
  expect(ids(stories)).toEqual(['topic', 'newer', 'older']);
  expect(ids(stories, 1)).toEqual(['topic']);
});

test('a generic tag alone does not relate two stories', () => {
  expect(ids([story('other', 'Mobile & Web', ['security'], 19)])).toEqual([]);
});
