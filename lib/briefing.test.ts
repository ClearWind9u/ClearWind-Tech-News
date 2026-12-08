import { describe, expect, test } from 'vitest';
import type { NewsItem } from '../types/news';
import { pickDailyBriefing } from './briefing';

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

function article(id: string, category: string, hotScore: number, ageHours: number): NewsItem {
  return {
    id, category, hotScore,
    title_vi: id, title_en: id, originalTitle: id,
    summary_vi: ['a', 'b', 'c'], summary_en: ['a', 'b', 'c'],
    url: `https://example.com/${id}`, sourceName: 'GenK', sourceOrigin: 'vietnam',
    tags: [], readTimeMinutes: 3, publishedAt: hoursAgo(ageHours), upvotes: 0, commentsCount: 0,
  };
}

describe('pickDailyBriefing', () => {
  test('prefers one story per category, hottest first', () => {
    const picked = pickDailyBriefing([
      article('ai1', 'AI', 90, 1),
      article('ai2', 'AI', 80, 1),
      article('web', 'Web', 70, 1),
      article('sec', 'Sec', 60, 1),
    ]);
    expect(picked.map((a) => a.id)).toEqual(['ai1', 'web', 'sec']);
  });

  test('widens the time window when the last day has fewer than 3 stories', () => {
    const picked = pickDailyBriefing([article('new', 'AI', 50, 1), article('old', 'Web', 99, 40), article('older', 'Sec', 98, 45)]);
    expect(picked).toHaveLength(3);
  });

  test('empty input yields no briefing', () => {
    expect(pickDailyBriefing([])).toEqual([]);
  });
});
