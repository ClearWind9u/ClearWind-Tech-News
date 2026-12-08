import { describe, expect, test } from 'vitest';
import { parsePositiveInt } from './query_params';

describe('parsePositiveInt', () => {
  test.each([
    [null, 1],
    ['', 1],
    ['abc', 1],
    ['-3', 1],
    ['0', 1],
    ['2.7', 2],
    ['7', 7],
    ['1e9', 1],
    ['999', 48],
  ])('%s -> %s', (input, expected) => {
    expect(parsePositiveInt(input, 1, 48)).toBe(expected);
  });
});
