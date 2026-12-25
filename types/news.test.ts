import { describe, expect, test } from 'vitest';
import { isTimeFilterOption, NewsItemSchema } from './news';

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
