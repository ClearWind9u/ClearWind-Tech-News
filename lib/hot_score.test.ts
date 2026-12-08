import { describe, expect, test } from 'vitest';
import { computeHotScore, BASELINE_HOT_SCORE } from './hot_score';

describe('computeHotScore', () => {
  test('item without engagement gets the neutral baseline', () => {
    expect(computeHotScore({ upvotes: 0, commentsCount: 0 })).toBe(BASELINE_HOT_SCORE);
    expect(computeHotScore({})).toBe(BASELINE_HOT_SCORE);
  });

  test('more engagement ranks higher', () => {
    const big = computeHotScore({ upvotes: 400, commentsCount: 150 });
    const small = computeHotScore({ upvotes: 60, commentsCount: 5 });
    expect(big).toBeGreaterThan(small);
    expect(small).toBeGreaterThan(BASELINE_HOT_SCORE);
  });

  test('always an integer within schema bounds 1..100', () => {
    for (const upvotes of [0, 1, 50, 10_000, 1e9]) {
      const score = computeHotScore({ upvotes, commentsCount: upvotes });
      expect(Number.isInteger(score)).toBe(true);
      expect(score).toBeGreaterThanOrEqual(1);
      expect(score).toBeLessThanOrEqual(99);
    }
  });

  test('negative or non-finite counts are treated as zero', () => {
    expect(computeHotScore({ upvotes: -5, commentsCount: Number.NaN })).toBe(BASELINE_HOT_SCORE);
  });

  test('deterministic', () => {
    const input = { upvotes: 789, commentsCount: 595 };
    expect(computeHotScore(input)).toBe(computeHotScore(input));
  });
});
