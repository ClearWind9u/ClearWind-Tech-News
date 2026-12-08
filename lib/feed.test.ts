import { describe, expect, test } from 'vitest';
import type { NewsItem } from '../types/news';
import { mergeFeeds, selectInitialArticles, toClientArticle } from './feed';

function article(id: string, day: number, hotScore: number): NewsItem {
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
    hotScore,
    readTimeMinutes: 3,
    publishedAt: `2026-12-${String(day).padStart(2, '0')}T00:00:00.000Z`,
    contentSnippet: 'long raw text',
    authorAvatar: 'https://example.com/a.png',
    upvotes: 0,
    commentsCount: 0,
  };
}

describe('selectInitialArticles', () => {
  const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
  const at = (id: string, d: number, hot: number, category = 'Software Engineering') => ({
    ...article(id, 1, hot),
    publishedAt: daysAgo(d),
    category,
  });

  test('returns the newest N plus the briefing picks, newest first', () => {
    const pool = [at('newest', 0.1, 50), at('new', 0.2, 50), at('hot-older', 0.5, 99, 'Cybersecurity'), at('old', 20, 50)];
    const ids = selectInitialArticles(pool, 2).map((a) => a.id);
    expect(ids.slice(0, 2)).toEqual(['newest', 'new']);
    expect(ids).toContain('hot-older');
    expect(ids).not.toContain('old');
  });

  test('does not duplicate an article that is both newest and a briefing pick', () => {
    const pool = [at('a', 0.1, 99), at('b', 0.2, 50), at('c', 0.3, 50)];
    expect(selectInitialArticles(pool, 3)).toHaveLength(3);
  });
});

describe('mergeFeeds', () => {
  test('keeps first-paint articles missing from a stale feed, newest first', () => {
    const merged = mergeFeeds([article('fresh', 10, 50)], [article('a', 9, 50), article('b', 1, 50)]);
    expect(merged.map((a) => a.id)).toEqual(['fresh', 'a', 'b']);
  });
  test('prefers the fetched copy of the same article', () => {
    const merged = mergeFeeds([article('a', 9, 50)], [{ ...article('a', 9, 50), title_vi: 'new' }]);
    expect(merged).toHaveLength(1);
    expect(merged[0].title_vi).toBe('new');
  });
});

describe('toClientArticle', () => {
  test('drops fields the browser never reads and keeps the rest', () => {
    const slim = toClientArticle(article('x', 1, 50));
    expect(slim).not.toHaveProperty('contentSnippet');
    expect(slim).not.toHaveProperty('authorAvatar');
    expect(slim.summary_vi).toHaveLength(3);
    expect(slim.originalTitle).toBe('x');
  });
});
