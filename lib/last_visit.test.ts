import { describe, expect, test } from 'vitest';
import { findReadMarker, leaveVisit, newestDate, parseVisit, recordVisit, type Visit } from './last_visit';

const NOW = Date.parse('2026-12-26T12:00:00.000Z');
const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();
const story = (id: string, minutes: number, sourceName = 'GenK') => ({ id, sourceName, publishedAt: minutesAgo(minutes) });
const visit = (marker: number, latest: number, lastActiveAt: number): Visit => ({
  v: 1, marker: minutesAgo(marker), latest: minutesAgo(latest), lastActiveAt: minutesAgo(lastActiveAt),
});

describe('parseVisit', () => {
  test('round-trips', () => expect(parseVisit(JSON.stringify(visit(90, 60, 5)), NOW)).toEqual(visit(90, 60, 5)));
  test('corrupt, unreadable and future values count as no visit', () => {
    for (const stored of [null, '{oops', '{}', JSON.stringify({ ...visit(90, 60, 5), marker: 'soon' }), JSON.stringify(visit(90, -60, 5)), JSON.stringify(visit(90, 60, -5))]) {
      expect(parseVisit(stored, NOW)).toBeNull();
    }
  });
});

describe('recordVisit', () => {
  test('the first visit starts at the newest story, so nothing is new', () => {
    expect(recordVisit(null, NOW, minutesAgo(10))).toEqual(visit(10, 10, 0));
  });
  test('reading an article before ever seeing the list stores nothing', () => expect(recordVisit(null, NOW)).toBeNull());
  test('within 30 minutes the marker stays and newer stories are remembered', () => {
    expect(recordVisit(visit(90, 60, 29), NOW, minutesAgo(3))).toEqual(visit(90, 3, 0));
  });
  test('after 30 minutes away the marker moves to the newest story of the visit before', () => {
    expect(recordVisit(visit(90, 60, 31), NOW, minutesAgo(3))).toEqual(visit(60, 3, 0));
  });
  test('an older list never moves the newest story back', () => {
    expect(recordVisit(visit(90, 60, 5), NOW, minutesAgo(70))!.latest).toBe(minutesAgo(60));
  });
  test('an article opened first after a break starts the visit without hiding what is new', () => {
    const atArticle = recordVisit(visit(90, 60, 600), NOW);
    expect(atArticle).toEqual(visit(60, 60, 0));
    expect(recordVisit(atArticle, NOW, minutesAgo(3))!.marker).toBe(minutesAgo(60));
  });
});

test('leaving is activity, however long the page was open', () => {
  expect(leaveVisit(visit(90, 60, 45), NOW)).toEqual(visit(90, 60, 0));
});

test('newestDate skips unreadable and future dates', () => {
  expect(newestDate([{ publishedAt: 'x' }, story('future', -5), story('b', 9), story('a', 4)], NOW)).toBe(minutesAgo(4));
  expect(newestDate([{ publishedAt: 'x' }], NOW)).toBeNull();
});

describe('findReadMarker', () => {
  const feed = [story('n1', 1), story('n2', 2), story('n3', 3), story('o1', 20), story('o2', 30)];

  test('no marker, or nothing newer than it', () => {
    expect(findReadMarker(null, feed, feed, [], NOW)).toEqual({ newCount: 0 });
    expect(findReadMarker(minutesAgo(1), feed, feed, [], NOW)).toEqual({ newCount: 0 });
  });
  test('counts newer stories and names the last of them', () => {
    expect(findReadMarker(minutesAgo(20), feed, feed, [], NOW)).toEqual({ newCount: 3, lastNewId: 'n3' });
  });
  test('top stories are counted, but do not push the label down', () => {
    const top = [story('t1', 2), story('t2', 40)];
    expect(findReadMarker(minutesAgo(20), [...top, ...feed], feed, top, NOW)).toEqual({ newCount: 4, lastNewId: 'n3' });
  });
  test('only top stories are new: a count, no label', () => {
    const top = [story('t1', 2)];
    expect(findReadMarker(minutesAgo(3), [...top, story('o1', 20)], [story('o1', 20)], top, NOW)).toEqual({ newCount: 1, lastNewId: undefined });
  });
  test('a marker older than every known story has no place in the list', () => {
    expect(findReadMarker(minutesAgo(500), feed, feed, [], NOW)).toEqual({ newCount: 5, lastNewId: undefined });
  });
  test('the label waits while the feed on the page is shorter than the news', () => {
    expect(findReadMarker(minutesAgo(20), feed, feed.slice(0, 2), [], NOW)).toEqual({ newCount: 3, lastNewId: undefined });
  });
  test('unreadable and future dates are not news', () => {
    const odd = [story('future', -60), ...feed, { id: 'bad', sourceName: 'GenK', publishedAt: 'x' }];
    expect(findReadMarker(minutesAgo(20), odd, odd, [], NOW)).toEqual({ newCount: 3, lastNewId: 'n3' });
  });
});
