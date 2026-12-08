import { describe, expect, test } from 'vitest';
import { matchSearchQuery } from './search_utils';

describe('matchSearchQuery', () => {
  test('matches at word starts only', () => {
    expect(matchSearchQuery('rust', 'Rust 1.90 ships')).toBe(true);
    expect(matchSearchQuery('rust', 'Zero trust networks')).toBe(false);
  });
  test('ignores Vietnamese diacritics and case', () => {
    expect(matchSearchQuery('tri tue', 'Trí tuệ nhân tạo')).toBe(true);
    expect(matchSearchQuery('Trí Tuệ', 'tri tue nhan tao')).toBe(true);
  });
  test('searches arrays and skips empty fields', () => {
    expect(matchSearchQuery('openai', undefined, null, ['Google', 'OpenAI'])).toBe(true);
  });
  test('special characters are literal', () => {
    expect(matchSearchQuery('c++', 'Học C++ hiện đại')).toBe(true);
    expect(matchSearchQuery('next.js', 'nextajs')).toBe(false);
  });
  test('empty query matches everything', () => {
    expect(matchSearchQuery('  ', 'anything')).toBe(true);
  });
});
