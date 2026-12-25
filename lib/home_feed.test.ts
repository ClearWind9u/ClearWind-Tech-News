import { describe, expect, test } from 'vitest';
import type { NewsItem } from '../types/news';
import { countRecent, orderFeed, pageWindow, pickDiscussed, pickTopOfWeek } from './home_feed';

const NOW = Date.parse('2026-12-25T12:00:00Z');
const story = (id: string, hoursOld: number, extra: Partial<NewsItem> = {}): NewsItem => ({
  id, title_vi: id, title_en: id, summary_vi: ['x'], summary_en: ['x'], originalTitle: id, url: `https://e.com/${id}`,
  sourceName: 'S', sourceOrigin: 'global', category: 'Cybersecurity', tags: [], hotScore: 50, readTimeMinutes: 2,
  publishedAt: new Date(NOW - hoursOld * 3_600_000).toISOString(), upvotes: 0, commentsCount: 0, ...extra,
});
const ids = (list: NewsItem[]) => list.map((a) => a.id);

test('countRecent counts only stories inside the window', () => {
  expect(countRecent([story('a', 1), story('b', 23.9), story('c', 24.1)], 24, NOW)).toBe(2);
});

test('pickDiscussed keeps only stories with real points or comments, hottest first', () => {
  const list = [story('quiet', 1), story('few', 1, { upvotes: 5 }), story('many', 90, { commentsCount: 40 }), story('old', 24 * 31, { upvotes: 900 })];
  expect(ids(pickDiscussed(list, 10, NOW))).toEqual(['many', 'few']);
  expect(ids(pickDiscussed(list, 1, NOW))).toEqual(['many']);
});

test('pickTopOfWeek ranks by score, skips excluded and older stories', () => {
  const list = [story('low', 1, { hotScore: 10 }), story('hero', 1, { hotScore: 99 }), story('top', 50, { hotScore: 90 }), story('old', 200, { hotScore: 95 })];
  expect(ids(pickTopOfWeek(list, new Map(), new Set(['hero']), 5, NOW))).toEqual(['top', 'low']);
});

test('orderFeed reorders trending only', () => {
  const list = [story('new', 1, { hotScore: 20 }), story('hot', 9, { hotScore: 80 })];
  expect(ids(orderFeed(list, 'trending', new Map()))).toEqual(['hot', 'new']);
  expect(orderFeed(list, 'latest', new Map())).toBe(list);
});

describe('pageWindow', () => {
  test('lists every page when there are few', () => expect(pageWindow(2, 3)).toEqual([1, 2, 3]));
  test('keeps first, last and neighbours', () => {
    expect(pageWindow(1, 20)).toEqual([1, 2, 3, 4, 5, 'gap-end', 20]);
    expect(pageWindow(10, 20)).toEqual([1, 'gap-start', 9, 10, 11, 'gap-end', 20]);
    expect(pageWindow(20, 20)).toEqual([1, 'gap-start', 16, 17, 18, 19, 20]);
  });
});
