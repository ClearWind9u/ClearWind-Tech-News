import { describe, expect, test } from 'vitest';
import { dayHeading, groupByDay, localDay, localTime, storyTime, vietnamClock, type Clock } from './feed_days';

const story = (id: string, publishedAt: string) => ({ id, publishedAt });
const clock = vietnamClock(Date.parse('2026-12-26T05:00:00Z'));
const labels = { today: 'Hôm nay', yesterday: 'Hôm qua' };

describe('groupByDay', () => {
  test('splits at local midnight and keeps the order', () => {
    // 17:00 UTC is midnight in Vietnam
    const groups = groupByDay([story('a', '2026-12-25T17:00:00Z'), story('b', '2026-12-25T16:59:59Z'), story('c', '2026-12-25T01:00:00Z')], clock);
    expect(groups.map((g) => [g.day, g.stories.map((s) => s.id)])).toEqual([['2026-12-26', ['a']], ['2026-12-25', ['b', 'c']]]);
  });

  test('follows the offset of each date, so daylight saving time does not move stories', () => {
    const summer = Date.parse('2026-07-01T00:00:00Z');
    const newYork: Clock = { now: 0, offsetAt: (time) => (time >= summer ? -240 : -300) };
    const groups = groupByDay([story('july', '2026-07-02T04:30:00Z'), story('march', '2026-03-02T04:30:00Z')], newYork);
    expect(groups.map((g) => g.day)).toEqual(['2026-07-02', '2026-03-01']);
  });

  test('returns nothing for an empty page and survives an unreadable date', () => {
    expect(groupByDay([], clock)).toEqual([]);
    expect(groupByDay([story('x', 'soon')], clock)).toEqual([{ day: '', stories: [story('x', 'soon')] }]);
  });
});

test('localTime is zero padded', () => {
  expect(localTime('2026-12-25T18:05:00Z', clock)).toBe('01:05');
  expect(localTime('soon', clock)).toBe('');
});

describe('dayHeading', () => {
  const today = localDay(clock.now, clock);
  test('names today and yesterday', () => {
    expect(dayHeading('2026-12-26', today, 'vi', labels)).toBe('Hôm nay, thứ Bảy 26/12');
    expect(dayHeading('2026-12-25', today, 'vi', labels)).toBe('Hôm qua, thứ Sáu 25/12');
    expect(dayHeading('2026-12-26', today, 'en', { today: 'Today', yesterday: 'Yesterday' })).toBe('Today, Saturday, December 26');
  });
  test('starts other days with a capital and adds the year when it differs', () => {
    expect(dayHeading('2026-12-24', today, 'vi', labels)).toBe('Thứ Năm 24/12');
    expect(dayHeading('2026-12-20', today, 'vi', labels)).toBe('Chủ Nhật 20/12');
    expect(dayHeading('2025-12-31', today, 'vi', labels)).toBe('Thứ Tư 31/12/2025');
    expect(dayHeading('2025-12-31', today, 'en', labels)).toBe('Wednesday, December 31, 2025');
  });
  test('yesterday works across a new year', () => {
    expect(dayHeading('2026-12-31', '2027-01-01', 'vi', labels)).toBe('Hôm qua, thứ Năm 31/12/2026');
  });
  test('is empty for an unreadable date', () => expect(dayHeading('', today, 'vi', labels)).toBe(''));
});

test('storyTime adds the date only for stories of another day', () => {
  expect(storyTime('2026-12-26T01:30:00Z', clock)).toBe('08:30');
  expect(storyTime('2026-12-25T10:05:00Z', clock)).toBe('17:05 25/12');
  expect(storyTime('soon', clock)).toBe('');
});
