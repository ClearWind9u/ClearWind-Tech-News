import { describe, expect, test } from 'vitest';
import { isSuppressed, MAX_STRIKES, pruneRejected, recordRejection, type RejectedCache } from './rejected_cache';

const now = new Date('2026-12-08T00:00:00.000Z');

describe('recordRejection / isSuppressed', () => {
  test('a final verdict suppresses at once', () => {
    const cache: RejectedCache = {};
    recordRejection(cache, 'a', now, true);
    expect(isSuppressed(cache, 'a')).toBe(true);
  });

  test('our own failures only suppress after MAX_STRIKES attempts', () => {
    const cache: RejectedCache = {};
    for (let i = 1; i < MAX_STRIKES; i++) {
      recordRejection(cache, 'b', now, false);
      expect(isSuppressed(cache, 'b')).toBe(false);
    }
    recordRejection(cache, 'b', now, false);
    expect(isSuppressed(cache, 'b')).toBe(true);
  });

  test('unknown ids are never suppressed', () => {
    expect(isSuppressed({}, 'nope')).toBe(false);
  });
});

describe('pruneRejected', () => {
  test('keeps recent entries and drops expired or invalid ones', () => {
    const cache: RejectedCache = {
      fresh: { at: '2026-12-05T00:00:00.000Z', strikes: 3 },
      old: { at: '2026-11-20T00:00:00.000Z', strikes: 3 },
      broken: { at: 'x', strikes: 3 },
    };
    expect(Object.keys(pruneRejected(cache, now))).toEqual(['fresh']);
  });
});
