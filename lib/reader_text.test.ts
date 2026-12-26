import { describe, expect, it } from 'vitest';
import { formatPublishedAt } from './reader_text';

describe('formatPublishedAt', () => {
  it('uses Vietnam time in both languages, crossing midnight', () => {
    expect(formatPublishedAt('2026-12-24T18:41:00.000Z', 'vi')).toBe('25/12/2026, 01:41');
    expect(formatPublishedAt('2026-12-24T18:41:00.000Z', 'en')).toBe('Dec 25, 2026, 01:41 GMT+7');
  });

  it('returns an empty string for an invalid date', () => {
    expect(formatPublishedAt('soon', 'vi')).toBe('');
  });
});
