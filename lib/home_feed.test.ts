import { describe, expect, test } from 'vitest';
import type { NewsItem } from '../types/news';
import { DEFAULT_FILTERS } from './filters';
import { isPlainFeed, needsFullFeed, orderFeed, pageWindow } from './home_feed';

const story = (id: string, hotScore: number): NewsItem => ({
  id, title_vi: id, title_en: id, summary_vi: ['x'], summary_en: ['x'], originalTitle: id, url: `https://e.com/${id}`,
  sourceName: 'S', sourceOrigin: 'global', category: 'Cybersecurity', tags: [], hotScore, readTimeMinutes: 2,
  publishedAt: '2026-12-25T12:00:00Z', upvotes: 0, commentsCount: 0,
});

test('orderFeed reorders trending only', () => {
  const list = [story('new', 20), story('hot', 80)];
  expect(orderFeed(list, 'trending', new Map()).map((a) => a.id)).toEqual(['hot', 'new']);
  expect(orderFeed(list, 'latest', new Map())).toBe(list);
});

test('isPlainFeed is false for any filter or another order', () => {
  expect(isPlainFeed(DEFAULT_FILTERS)).toBe(true);
  expect(isPlainFeed({ ...DEFAULT_FILTERS, sort: 'trending' })).toBe(false);
  expect(isPlainFeed({ ...DEFAULT_FILTERS, status: 'unread' })).toBe(false);
  expect(isPlainFeed({ ...DEFAULT_FILTERS, query: ' ' })).toBe(true);
});

describe('needsFullFeed', () => {
  test('a plain first visit lives on the server payload', () => {
    expect(needsFullFeed(DEFAULT_FILTERS, 1, false)).toBe(false);
  });
  test('muted sources leave gaps in the server payload', () => {
    expect(needsFullFeed(DEFAULT_FILTERS, 1, false, true)).toBe(true);
  });
  test.each([
    ['a dialog is open', DEFAULT_FILTERS, 1, true],
    ['another page', DEFAULT_FILTERS, 2, false],
    ['a category', { ...DEFAULT_FILTERS, categories: ['Cybersecurity'] }, 1, false],
    ['another order', { ...DEFAULT_FILTERS, sort: 'discussed' as const }, 1, false],
  ])('loads everything when %s', (_, filters, page, isPanelOpen) => {
    expect(needsFullFeed(filters, page, isPanelOpen)).toBe(true);
  });
});

describe('pageWindow', () => {
  test('lists every page when there are few', () => expect(pageWindow(2, 3)).toEqual([1, 2, 3]));
  test('keeps first, last and neighbours', () => {
    expect(pageWindow(1, 20)).toEqual([1, 2, 3, 4, 5, 'gap-end', 20]);
    expect(pageWindow(10, 20)).toEqual([1, 'gap-start', 9, 10, 11, 'gap-end', 20]);
    expect(pageWindow(20, 20)).toEqual([1, 'gap-start', 16, 17, 18, 19, 20]);
  });
});
