import { describe, expect, test } from 'vitest';
import { parseRunOptions } from './fetch_news';

describe('parseRunOptions', () => {
  test('defaults to a full, saving run', () => {
    expect(parseRunOptions([])).toEqual({ dryRun: false, listModels: false, limit: Number.POSITIVE_INFINITY, source: undefined });
  });
  test('reads --dry-run, --limit and --source', () => {
    expect(parseRunOptions(['--dry-run', '--limit=3', '--source=verge'])).toEqual({ dryRun: true, listModels: false, limit: 3, source: 'verge' });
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

describe('parseRunOptions safety', () => {
  test.each([['--dryrun'], ['--dry_run'], ['--limit', '3'], ['dry-run']])('rejects %s', (...args) => {
    expect(() => parseRunOptions(args)).toThrow(/Unknown option/);
  });
});
