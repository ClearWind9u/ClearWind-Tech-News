import { describe, expect, test } from 'vitest';
import { isArticleInTimeRange, isTimeFilterOption, NewsItemSchema } from './news';

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

describe('isArticleInTimeRange', () => {
  test('24h keeps only the last day', () => {
    expect(isArticleInTimeRange(hoursAgo(23), '24h')).toBe(true);
    expect(isArticleInTimeRange(hoursAgo(25), '24h')).toBe(false);
  });
  test('7d keeps the last week', () => {
    expect(isArticleInTimeRange(hoursAgo(24 * 6), '7d')).toBe(true);
    expect(isArticleInTimeRange(hoursAgo(24 * 8), '7d')).toBe(false);
  });
  test('all keeps 30 days and drops older stories', () => {
    expect(isArticleInTimeRange(hoursAgo(24 * 29), 'all')).toBe(true);
    expect(isArticleInTimeRange(hoursAgo(24 * 31), 'all')).toBe(false);
  });
  test('unparseable dates are kept rather than hidden', () => {
    expect(isArticleInTimeRange('not-a-date', '24h')).toBe(true);
  });
});

describe('isTimeFilterOption', () => {
  test.each([['all', true], ['24h', true], ['7d', true], ['3d', false], ['archived', false], [null, false]])(
    '%s -> %s',
    (value, expected) => expect(isTimeFilterOption(value)).toBe(expected)
  );
});

describe('NewsItemSchema URLs', () => {
  const base = {
    id: 'a', title_vi: 'a', title_en: 'a', summary_vi: ['a'], summary_en: ['a'], originalTitle: 'a',
    url: 'https://example.com/a', sourceName: 'GenK', sourceOrigin: 'vietnam', category: 'Software Engineering',
    tags: [], hotScore: 50, readTimeMinutes: 3, publishedAt: '2026-12-01T00:00:00.000Z',
  };
  test('rejects non-web article links', () => {
    expect(NewsItemSchema.safeParse({ ...base, url: 'javascript:alert(1)' }).success).toBe(false);
  });
  test('drops a non-web thumbnail but keeps the article', () => {
    const parsed = NewsItemSchema.parse({ ...base, thumbnailUrl: 'javascript:alert(1)' });
    expect(parsed.thumbnailUrl).toBeUndefined();
  });
  test('keeps a normal https thumbnail', () => {
    expect(NewsItemSchema.parse({ ...base, thumbnailUrl: 'https://cdn.example.com/a.jpg' }).thumbnailUrl).toBe('https://cdn.example.com/a.jpg');
  });
});
