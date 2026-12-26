import { describe, expect, it } from 'vitest';
import { DEFAULT_FILTERS, countActiveFilters, readFilters, readPage, toggleValue, writeFilters, type FeedFilters } from './filters';

const read = (query: string) => readFilters(new URLSearchParams(query));

describe('feed filters in the URL', () => {
  it('keeps a clean URL for the default feed', () => {
    expect(writeFilters(DEFAULT_FILTERS).toString()).toBe('');
    expect(read('')).toEqual(DEFAULT_FILTERS);
  });

  it('round-trips every field', () => {
    const filters: FeedFilters = {
      query: 'tác giả:"An Bình" -apple',
      categories: ['AI & Machine Learning', 'Cybersecurity'],
      sources: ['GenK'],
      tags: ['C++'],
      origin: 'vietnam',
      time: '7d',
      from: '2026-12-01',
      to: '2026-12-24',
      status: 'saved',
      length: 'short',
      discussed: true,
      sort: 'relevance',
    };
    expect(read(writeFilters(filters).toString())).toEqual(filters);
  });

  it('accepts links made before the redesign', () => {
    expect(read('unread=1').status).toBe('unread');
    expect(read('sort=unread')).toMatchObject({ status: 'unread', sort: 'latest' });
    expect(read('category=Cybersecurity&tag=Rust')).toMatchObject({ categories: ['Cybersecurity'], tags: ['Rust'] });
    expect(read('category=all').categories).toEqual([]);
  });

  it('falls back to the latest order for the removed "for you" sort', () => {
    expect(read('sort=forYou')).toEqual(DEFAULT_FILTERS);
  });

  it('reads the page number, anything else is page 1', () => {
    const page = (query: string) => readPage(new URLSearchParams(query));
    expect(page('page=3')).toBe(3);
    for (const bad of ['', 'page=', 'page=0', 'page=-2', 'page=x', 'page=2.5', 'page=2x']) expect(page(bad)).toBe(1);
  });

  it('ignores invalid and duplicate values', () => {
    expect(read('from=2026-02-31&to=x&origin=mars&time=9y&sort=1&status=&length=huge')).toEqual(DEFAULT_FILTERS);
    expect(read('tag=Rust&tag=Rust&tag=%20').tags).toEqual(['Rust']);
  });
});

it('counts narrowing choices, not the sort order', () => {
  expect(countActiveFilters({ ...DEFAULT_FILTERS, sort: 'trending' })).toBe(0);
  expect(countActiveFilters({ ...DEFAULT_FILTERS, query: ' a ', tags: ['x', 'y'], from: '2026-12-01', to: '2026-12-02' })).toBe(4);
});

it('toggles a value without changing the input', () => {
  const values = ['a'];
  expect(toggleValue(values, 'b')).toEqual(['a', 'b']);
  expect(toggleValue(values, 'a')).toEqual([]);
  expect(values).toEqual(['a']);
});
