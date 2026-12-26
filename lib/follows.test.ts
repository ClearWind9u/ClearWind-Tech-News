import { describe, expect, test } from 'vitest';
import { DEFAULT_FILTERS } from './filters';
import { EMPTY_FOLLOWS, MAX_TOPICS, isFollowed, isFollowingFeed, parseFollows, toggleMutedSource, toggleTopic, type Follows } from './follows';

const follows = (topics: string[], mutedSources: string[] = []): Follows => ({ v: 1, topics, mutedSources });
const many = (count: number) => Array.from({ length: count }, (_, i) => `Topic ${i}`);

describe('parseFollows', () => {
  test('nothing stored, corrupt JSON and other shapes give empty lists', () => {
    for (const stored of [null, '', '{oops', '[]', 'null', '{"v":2,"topics":["Rust"],"mutedSources":[]}', '{"v":1,"topics":"Rust"}']) {
      expect(parseFollows(stored)).toEqual(EMPTY_FOLLOWS);
    }
  });
  test('round-trips', () => {
    const saved = follows(['OpenAI'], ['Viblo Tech']);
    expect(parseFollows(JSON.stringify(saved))).toEqual(saved);
  });
  test('drops blanks and repeats, ignoring case, and keeps at most the limit', () => {
    expect(parseFollows(JSON.stringify(follows(['Nvidia', ' ', 'NVIDIA'], ['GenK', 'GenK'])))).toEqual(follows(['Nvidia'], ['GenK']));
    expect(parseFollows(JSON.stringify(follows(many(30)))).topics).toHaveLength(MAX_TOPICS);
  });
});

describe('toggleTopic', () => {
  test('adds, then removes whatever the case', () => {
    const added = toggleTopic(EMPTY_FOLLOWS, 'OpenAI');
    expect(added).toEqual(follows(['OpenAI']));
    expect(isFollowed(added!, 'openai')).toBe(true);
    expect(toggleTopic(added!, 'OPENAI')).toEqual(EMPTY_FOLLOWS);
  });
  test('refuses the topic after the limit, still removes', () => {
    const full = follows(many(MAX_TOPICS));
    expect(toggleTopic(full, 'Rust')).toBeNull();
    expect(toggleTopic(full, 'Topic 0')!.topics).toHaveLength(MAX_TOPICS - 1);
  });
});

test('toggleMutedSource adds and removes', () => {
  const muted = toggleMutedSource(follows(['Rust']), 'GenK');
  expect(muted).toEqual(follows(['Rust'], ['GenK']));
  expect(toggleMutedSource(muted, 'GenK')).toEqual(follows(['Rust']));
});

describe('isFollowingFeed', () => {
  const topics = ['OpenAI', 'Apple'];
  test('same topics in any order and case, in any sort order', () => {
    expect(isFollowingFeed({ ...DEFAULT_FILTERS, tags: ['apple', 'OPENAI'] }, topics)).toBe(true);
    expect(isFollowingFeed({ ...DEFAULT_FILTERS, tags: topics, sort: 'trending' }, topics)).toBe(true);
  });
  test('no follows, other topics or another filter is not the Following feed', () => {
    expect(isFollowingFeed(DEFAULT_FILTERS, [])).toBe(false);
    expect(isFollowingFeed({ ...DEFAULT_FILTERS, tags: ['OpenAI'] }, topics)).toBe(false);
    expect(isFollowingFeed({ ...DEFAULT_FILTERS, tags: [...topics, 'Rust'] }, topics)).toBe(false);
    expect(isFollowingFeed({ ...DEFAULT_FILTERS, tags: topics, status: 'unread' }, topics)).toBe(false);
  });
});
