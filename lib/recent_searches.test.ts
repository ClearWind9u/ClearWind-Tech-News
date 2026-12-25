import { expect, test } from 'vitest';
import { addRecentSearch, parseRecentSearches } from './recent_searches';

test('keeps the 6 newest searches without repeats', () => {
  const six = ['a', 'b', 'c', 'd', 'e', 'f'];
  expect(addRecentSearch(six, ' g ')).toEqual(['g', 'a', 'b', 'c', 'd', 'e']);
  expect(addRecentSearch(six, 'C')).toEqual(['C', 'a', 'b', 'd', 'e', 'f']);
  expect(addRecentSearch(six, '  ')).toEqual(six);
});

test('survives broken storage', () => {
  for (const stored of [null, '', '{', '{"a":1}', 'null']) expect(parseRecentSearches(stored)).toEqual([]);
  expect(parseRecentSearches('["rust", 5, "", "go"]')).toEqual(['rust', 'go']);
});
