import { describe, expect, test } from 'vitest';
import { enrichBookmarkEntries, parseStoredBookmarks, toggleBookmarkEntry, type BookmarkSource } from './bookmarks';

const article: BookmarkSource = {
  id: 'a1',
  title_vi: 'Tiêu đề',
  title_en: 'Title',
  url: 'https://example.com/a1',
  sourceName: 'GenK',
  publishedAt: '2026-12-01T00:00:00.000Z',
};

describe('parseStoredBookmarks', () => {
  test('migrates the legacy id array', () => {
    expect(parseStoredBookmarks('["a1","a2"]')).toEqual([{ id: 'a1' }, { id: 'a2' }]);
  });
  test('corrupt or non-array JSON yields an empty list', () => {
    expect(parseStoredBookmarks('{oops')).toEqual([]);
    expect(parseStoredBookmarks('{"id":"a1"}')).toEqual([]);
    expect(parseStoredBookmarks(null)).toEqual([]);
  });
  test('removes duplicates and invalid items', () => {
    expect(parseStoredBookmarks('["a1", {"id":"a1"}, 3, "", {"x":1}]').map((e) => e.id)).toEqual(['a1']);
  });
  test('round-trips snapshots', () => {
    const saved = toggleBookmarkEntry([], article, new Date('2026-12-07T00:00:00.000Z'));
    expect(parseStoredBookmarks(JSON.stringify(saved))).toEqual(saved);
  });
});

describe('toggleBookmarkEntry', () => {
  test('adds a snapshot then removes it', () => {
    const added = toggleBookmarkEntry([], article, new Date('2026-12-07T00:00:00.000Z'));
    expect(added).toEqual([{ ...article, savedAt: '2026-12-07T00:00:00.000Z' }]);
    expect(toggleBookmarkEntry(added, article)).toEqual([]);
  });
});

describe('enrichBookmarkEntries', () => {
  test('fills legacy entries from loaded articles and leaves unknown ones untouched', () => {
    const result = enrichBookmarkEntries([{ id: 'a1' }, { id: 'gone' }], [article]);
    expect(result[0].url).toBe(article.url);
    expect(result[1]).toEqual({ id: 'gone' });
  });

  test('returns the same instance when there is nothing to fill', () => {
    const entries = [{ ...article, savedAt: 'x' }, { id: 'gone' }];
    expect(enrichBookmarkEntries(entries, [article])).toBe(entries);
  });
});
