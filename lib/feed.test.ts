import { describe, expect, test } from 'vitest';
import type { NewsItem } from '../types/news';
import { mergeFeeds, selectInitialArticles, toClientArticle } from './feed';

function article(id: string, day: number): NewsItem {
  return {
    id,
    title_vi: id,
    title_en: id,
    summary_vi: ['a', 'b', 'c'],
    summary_en: ['a', 'b', 'c'],
    originalTitle: id,
    url: `https://example.com/${id}`,
    sourceName: 'GenK',
    sourceOrigin: 'vietnam',
    category: 'Software Engineering',
    tags: [],
    hotScore: 50,
    readTimeMinutes: 3,
    publishedAt: `2026-12-${String(day).padStart(2, '0')}T00:00:00.000Z`,
    contentSnippet: 'long raw text',
    authorAvatar: 'https://example.com/a.png',
    upvotes: 0,
    commentsCount: 0,
  };
}

describe('selectInitialArticles', () => {
  const pool = [article('old-lead', 1), article('d9', 9), article('old-twin', 2), article('d8', 8), article('d7', 7)];

  test('returns the newest N, newest first, without fields the browser never reads', () => {
    const picked = selectInitialArticles(pool, [], [], 2);
    expect(picked.map((a) => a.id)).toEqual(['d9', 'd8']);
    expect(picked[0]).not.toHaveProperty('contentSnippet');
  });

  test('adds the top stories and every other report of a story on the page', () => {
    const ids = selectInitialArticles(pool, [pool[0]], [['old-lead', 'old-twin'], ['d7', 'gone']], 1).map((a) => a.id);
    expect(ids).toEqual(['d9', 'old-twin', 'old-lead']);
  });

  test('does not duplicate a top story that is also new', () => {
    expect(selectInitialArticles(pool, [pool[1]], [], 2)).toHaveLength(2);
  });
});

describe('mergeFeeds', () => {
  test('keeps first-paint articles missing from a stale feed, newest first', () => {
    const merged = mergeFeeds([article('fresh', 10)], [article('a', 9), article('b', 1)]);
    expect(merged.map((a) => a.id)).toEqual(['fresh', 'a', 'b']);
  });
  test('prefers the fetched copy of the same article', () => {
    const merged = mergeFeeds([article('a', 9)], [{ ...article('a', 9), title_vi: 'new' }]);
    expect(merged).toHaveLength(1);
    expect(merged[0].title_vi).toBe('new');
  });
});

describe('toClientArticle', () => {
  test('drops fields the browser never reads and keeps the rest', () => {
    const slim = toClientArticle(article('x', 1));
    expect(slim).not.toHaveProperty('contentSnippet');
    expect(slim).not.toHaveProperty('authorAvatar');
    expect(slim.summary_vi).toHaveLength(3);
    expect(slim.originalTitle).toBe('x');
  });
});
