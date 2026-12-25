import { describe, expect, test } from 'vitest';
import { addToReadingDay, localDayKey, parseReadingDay } from './reading_goal';

describe('localDayKey', () => {
  test('uses the local calendar day, zero padded', () => {
    expect(localDayKey(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
    expect(localDayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(localDayKey(new Date(2026, 0, 6, 0, 0))).toBe('2026-01-06');
  });
});

describe('parseReadingDay', () => {
  const today = '2026-12-25';
  test('keeps the same day and drops duplicates or non-string ids', () => {
    expect(parseReadingDay('{"day":"2026-12-25","ids":["a","a",3,"","b"]}', today)).toEqual({ day: today, ids: ['a', 'b'] });
  });
  test('starts over on another day', () => {
    expect(parseReadingDay('{"day":"2026-12-24","ids":["a"]}', today)).toEqual({ day: today, ids: [] });
  });
  test.each([null, '', 'not json', 'null', '[]', '{"day":"2026-12-25","ids":"a"}'])('invalid value %s gives an empty day', (raw) => {
    expect(parseReadingDay(raw, today)).toEqual({ day: today, ids: [] });
  });
});

describe('addToReadingDay', () => {
  test('counts a story once', () => {
    const one = addToReadingDay({ day: '2026-12-25', ids: [] }, 'a', '2026-12-25');
    expect(one.ids).toEqual(['a']);
    expect(addToReadingDay(one, 'a', '2026-12-25')).toBe(one);
  });
  test('a page left open past midnight starts a new day', () => {
    expect(addToReadingDay({ day: '2026-12-25', ids: ['a', 'b'] }, 'c', '2026-12-26')).toEqual({ day: '2026-12-26', ids: ['c'] });
  });
});
