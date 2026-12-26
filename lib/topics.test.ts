import { describe, expect, test } from 'vitest';
import { followableTopics, isTopicTag, topTopics } from './topics';

describe('topics', () => {
  test('category-like and generic tags are not topics', () => {
    for (const tag of ['AI', 'Machine Learning', 'Cybersecurity', 'Security', 'DevOps', 'Software Engineering', 'Tech']) {
      expect(isTopicTag(tag)).toBe(false);
    }
    for (const tag of ['Rust', 'OpenAI', 'Kubernetes', 'Apple']) expect(isTopicTag(tag)).toBe(true);
  });

  test('counts specific tags across articles, most frequent first', () => {
    expect(topTopics([['AI', 'OpenAI'], ['OpenAI', 'Rust'], ['Security']], 5)).toEqual([
      { tag: 'OpenAI', count: 2 },
      { tag: 'Rust', count: 1 },
    ]);
  });

  test('spellings of one topic are counted together, once per story', () => {
    expect(topTopics([['Nvidia'], ['NVIDIA', 'nvidia']], 5)).toEqual([{ tag: 'Nvidia', count: 2 }]);
  });

  test('a topic can be followed from three stories on, whatever the case of its tag', () => {
    const tags = [['Nvidia', 'AI'], ['NVIDIA', 'nvidia', 'AI'], ['Nvidia', 'Rust', 'AI'], ['Rust']];
    expect(followableTopics(tags)).toEqual(['Nvidia']);
  });
});
