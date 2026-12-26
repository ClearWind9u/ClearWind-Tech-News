import { describe, expect, test } from 'vitest';
import { parsePublishedDate, parseRunOptions } from './fetch_news';

describe('parseRunOptions', () => {
  test('defaults to a full, saving run', () => {
    expect(parseRunOptions([])).toEqual({ dryRun: false, listModels: false, backfillImages: false, limit: Number.POSITIVE_INFINITY, source: undefined });
  });
  test('reads --dry-run, --limit and --source', () => {
    expect(parseRunOptions(['--dry-run', '--limit=3', '--source=verge'])).toEqual({ dryRun: true, listModels: false, backfillImages: false, limit: 3, source: 'verge' });
  });
  test('ignores an invalid limit', () => {
    expect(parseRunOptions(['--limit=abc']).limit).toBe(Number.POSITIVE_INFINITY);
    expect(parseRunOptions(['--limit=0']).limit).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('parseRunOptions --list-models', () => {
  test('is recognised', () => {
    expect(parseRunOptions(['--list-models']).listModels).toBe(true);
  });
});

describe('parseRunOptions --backfill-images', () => {
  test('is recognised together with --dry-run', () => {
    expect(parseRunOptions(['--backfill-images', '--dry-run'])).toMatchObject({ backfillImages: true, dryRun: true });
  });
});

describe('parseRunOptions safety', () => {
  test.each([['--dryrun'], ['--dry_run'], ['--limit', '3'], ['dry-run']])('rejects %s', (...args) => {
    expect(() => parseRunOptions(args)).toThrow(/Unknown option/);
  });
});

describe('parsePublishedDate', () => {
  const now = new Date('2026-12-25T00:00:00Z');
  test.each([
    ['Viblo, no zone', '2026-12-24 23:09:41', 'vietnam', '2026-12-24T16:09:41.000Z'],
    ['Tuổi Trẻ, no zone', '12/24/2026 1:59:00 PM', 'vietnam', '2026-12-24T06:59:00.000Z'],
    ['Znews, zone given', 'Thu, 24 Dec 2026 21:03:57 +0700', 'vietnam', '2026-12-24T14:03:57.000Z'],
    ['Thanh Niên, short year', 'Thu, 24 Dec 26 19:15:00 +0700', 'vietnam', '2026-12-24T12:15:00.000Z'],
    ['GenK, hours-only zone', 'Thu, 24 Dec 2026 21:45:00 +07', 'vietnam', '2026-12-24T14:45:00.000Z'],
    ['zone after a dash', 'Thu, 24 Dec 2026 15:35:45 -0500', 'global', '2026-12-24T20:35:45.000Z'],
    ['GMT', 'Thu, 24 Dec 2026 10:00:00 GMT', 'global', '2026-12-24T10:00:00.000Z'],
    ['ISO', '2026-12-24T10:00:00Z', 'global', '2026-12-24T10:00:00.000Z'],
    ['ISO without zone', '2026-12-24T10:00:00', 'global', '2026-12-24T10:00:00.000Z'],
    ['never in the future', '2026-12-25 23:00:00', 'vietnam', '2026-12-25T00:00:00.000Z'],
    ['unreadable', 'soon', 'global', '2026-12-25T00:00:00.000Z'],
  ] as const)('%s', (_name, raw, origin, expected) => {
    expect(parsePublishedDate(raw, origin, now)).toBe(expected);
  });
  test('a missing date means now', () => {
    expect(parsePublishedDate(undefined, 'global', now)).toBe(now.toISOString());
  });
});
