import { describe, expect, test } from 'vitest';
import type { NewsItem } from '../types/news';
import { pickTopStories, replaceMutedTop } from './briefing';
import type { MultiSourceInfo } from './trend_clustering';

const NOW = Date.parse('2026-12-26T12:00:00.000Z');
const NO_GROUPS = new Map<string, MultiSourceInfo>();

function article(id: string, extra: Partial<NewsItem> & { ageHours?: number } = {}): NewsItem {
  const { ageHours = 1, ...fields } = extra;
  return {
    id, category: `category ${id}`, hotScore: 50,
    title_vi: id, title_en: id, originalTitle: id,
    summary_vi: ['a', 'b', 'c'], summary_en: ['a', 'b', 'c'],
    url: `https://example.com/${id}`, sourceName: `source ${id}`, sourceOrigin: 'vietnam', thumbnailUrl: 'https://example.com/p.jpg',
    tags: [], readTimeMinutes: 3, publishedAt: new Date(NOW - ageHours * 3_600_000).toISOString(), upvotes: 0, commentsCount: 0,
    ...fields,
  };
}

function group(...members: NewsItem[]): Map<string, MultiSourceInfo> {
  const info = { sourcesCount: members.length, sourceNames: members.map((a) => a.sourceName), articleIds: members.map((a) => a.id), boostScore: 6 };
  return new Map(members.map((a) => [a.id, info]));
}

const ids = (stories: NewsItem[]) => stories.map((a) => a.id);

describe('pickTopStories', () => {
  test('hottest first, newest first when scores are equal, six at most', () => {
    const stories = [article('a', { ageHours: 3 }), article('b', { ageHours: 2 }), article('hot', { hotScore: 90, ageHours: 9 }), article('c'), article('d', { ageHours: 4 }), article('e', { ageHours: 5 }), article('f', { ageHours: 6 })];
    expect(ids(pickTopStories(stories, NO_GROUPS, NOW))).toEqual(['hot', 'c', 'b', 'a', 'd', 'e']);
  });

  test('a story several outlets cover beats an equal one, and is shown once', () => {
    const [verge, techcrunch] = [article('verge', { ageHours: 8 }), article('techcrunch', { ageHours: 7 })];
    const picked = pickTopStories([article('solo'), article('solo2'), article('solo3'), article('solo4'), article('solo5'), article('solo6'), verge, techcrunch], group(verge, techcrunch), NOW);
    expect(ids(picked)).toEqual(['techcrunch', 'solo', 'solo2', 'solo3', 'solo4', 'solo5']);
  });

  test('the lead is the best story with a photo', () => {
    const picked = pickTopStories([article('bare', { hotScore: 90, thumbnailUrl: undefined }), article('photo', { hotScore: 70 }), article('other', { hotScore: 60 })], NO_GROUPS, NOW);
    expect(ids(picked)).toEqual(['photo', 'bare', 'other']);
  });

  test('one outlet does not fill the list while others have news', () => {
    const viblo = ['v1', 'v2', 'v3', 'v4', 'v5'].map((id) => article(id, { sourceName: 'Viblo', hotScore: 80 }));
    const picked = pickTopStories([...viblo, article('a'), article('b'), article('c'), article('d'), article('e')], NO_GROUPS, NOW);
    expect(ids(picked)).toEqual(['v1', 'a', 'b', 'c', 'd', 'e']);
  });

  test('widens the time window when the last day is too quiet, and fills up from one outlet if it must', () => {
    const old = ['o1', 'o2', 'o3', 'o4', 'o5'].map((id) => article(id, { sourceName: 'Viblo', ageHours: 40 }));
    expect(pickTopStories([article('new'), ...old, article('ancient', { ageHours: 24 * 20, hotScore: 99 })], NO_GROUPS, NOW)).toHaveLength(6);
  });

  test('empty input yields nothing', () => {
    expect(pickTopStories([], NO_GROUPS, NOW)).toEqual([]);
  });
});

describe('replaceMutedTop', () => {
  const [a, viblo, b, c, d] = [article('a'), article('viblo', { sourceName: 'Viblo' }), article('b'), article('c'), article('d')];

  test('the slot of a muted story goes to the newest visible story not on top yet', () => {
    expect(ids(replaceMutedTop([viblo, a, b], [a, c, d, b], ['Viblo']))).toEqual(['c', 'a', 'b']);
  });
  test('the slot disappears when nothing is left', () => {
    expect(ids(replaceMutedTop([a, viblo], [a], ['Viblo']))).toEqual(['a']);
  });
  test('nothing muted changes nothing', () => {
    const top = [a, viblo];
    expect(replaceMutedTop(top, [c], [])).toBe(top);
  });
});
