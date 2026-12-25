import { describe, expect, test } from 'vitest';
import { normalizeArticles } from './normalize_articles';

const valid = {
  id: 'a1',
  title_vi: 'Tiêu đề',
  title_en: 'Title',
  summary_vi: ['Một', 'Hai', 'Ba'],
  summary_en: ['One', 'Two', 'Three'],
  originalTitle: 'Title',
  url: 'https://example.com/a1',
  sourceName: 'Hacker News',
  sourceOrigin: 'global',
  category: 'Software Engineering',
  tags: ['Rust'],
  hotScore: 97,
  readTimeMinutes: 4,
  publishedAt: '2026-12-01T00:00:00.000Z',
  upvotes: 0,
  commentsCount: 0,
};

describe('normalizeArticles', () => {
  test('drops documents that fail the schema', () => {
    const result = normalizeArticles([valid, { ...valid, id: 'bad', url: 'not-a-url' }, null, 'x']);
    expect(result.map((a) => a.id)).toEqual(['a1']);
  });

  test('strips unknown fields such as Mongo _id', () => {
    const [article] = normalizeArticles([{ ...valid, _id: 'mongo-object-id' }]);
    expect(article).not.toHaveProperty('_id');
  });

  test('drops articles whose summary is template filler', () => {
    const filler = {
      ...valid,
      id: 'filler',
      summary_en: ['One', 'Two', 'Practical engineering impact and actionable takeaways for developers building with X.'],
    };
    expect(normalizeArticles([valid, filler]).map((a) => a.id)).toEqual(['a1']);
  });

  test('drops articles without exactly 3 points per language', () => {
    const twoPoints = { ...valid, id: 'two', summary_vi: ['Một', 'Hai'] };
    expect(normalizeArticles([valid, twoPoints]).map((a) => a.id)).toEqual(['a1']);
  });

  test('strips emoji from the author name', () => {
    const authors = ['TÂM DƯƠNG⭐', '⭐', 'Jess 2nd', undefined].map((authorName) => normalizeArticles([{ ...valid, authorName }])[0].authorName);
    expect(authors).toEqual(['TÂM DƯƠNG', undefined, 'Jess 2nd', undefined]);
  });

  test('replaces stored hotScore with the engagement-based score', () => {
    const [noEngagement] = normalizeArticles([valid]);
    expect(noEngagement.hotScore).toBe(50);
  });
});
