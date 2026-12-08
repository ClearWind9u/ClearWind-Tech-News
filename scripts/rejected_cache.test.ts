import { describe, expect, test } from 'vitest';
import { pruneRejected } from './rejected_cache';

describe('pruneRejected', () => {
  const now = new Date('2026-12-08T00:00:00.000Z');
  test('keeps recent rejections and drops expired or invalid ones', () => {
    expect(
      pruneRejected({ fresh: '2026-12-05T00:00:00.000Z', old: '2026-11-20T00:00:00.000Z', broken: 'x' }, now)
    ).toEqual({ fresh: '2026-12-05T00:00:00.000Z' });
  });
});
