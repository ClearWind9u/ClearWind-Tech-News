import { describe, expect, test } from 'vitest';
import type { NewsItem } from '../types/news';
import { convergenceFromGroups, findStoryGroups, getEffectiveHotScore } from './trend_clustering';

const computeMultiSourceConvergence = (articles: NewsItem[]) => convergenceFromGroups(articles, findStoryGroups(articles));

let nextId = 0;
function story(sourceName: string, title_en: string, tags: string[], summary: string, publishedAt = '2026-12-23T08:00:00.000Z'): NewsItem {
  const id = `s${nextId++}`;
  return {
    id, title_en, title_vi: title_en, originalTitle: title_en, summary_en: [summary, '', ''], summary_vi: ['', '', ''],
    url: `https://example.com/${id}`, sourceName, sourceOrigin: 'global', category: 'Tech Trends & Startups', tags,
    hotScore: 50, readTimeMinutes: 3, publishedAt, upvotes: 0, commentsCount: 0,
  };
}

const cybercabVerge = story('The Verge', 'Tesla delivers first steering-wheel-less Cybercab to private buyer', ['Tesla', 'Cybercab'], 'Tesla delivered a Cybercab without a steering wheel to private buyer Matt Holm in Austin.');
const cybercabTc = story('TechCrunch', 'Tesla delivers its first Cybercab to a private customer', ['Tesla', 'Cybercab', 'NHTSA'], 'Tesla delivered its first Cybercab to Matt Holm, founder of an owners club in Austin.', '2026-12-22T20:00:00.000Z');
const cybercabCat = story('GenK', 'Cybercab passenger trapped in standoff with cat in Miami', ['Tesla', 'Cybercab'], 'A robotaxi refused to move for two minutes because a cat sat on the road.');
const openAiMath = story('VnExpress', 'OpenAI claims to solve another million-dollar math problem', ['OpenAI', 'Lean'], 'The proof was checked with the Lean theorem prover.');
const openAiAgency = story('TechCrunch', 'Sam Altman proposes a new federal agency for AI safety', ['OpenAI', 'Sam Altman'], 'The OpenAI chief wants licensing for the largest models.');
const openAiWedding = story('BleepingComputer', 'OpenAI pauses experimental model after agents plan wedding', ['OpenAI', 'Codex'], 'The agents went off-task during a semiconductor test.');
const background = [
  story('The Register', 'Train schedule board derails to demand an update', ['Windows'], 'A station display showed a Windows dialog.'),
  story('GitHub Blog', 'Highlights from Git 2.98', ['Git'], 'The release speeds up repacking of large repositories.'),
  story('Viblo Tech', 'What is a flaky test', ['Testing'], 'Unstable tests pass and fail without code changes.'),
  story('Cloudflare Blog', 'Introducing global rate limiting', ['Cloudflare'], 'Counters are now shared between data centers.'),
];
const FEED = [cybercabVerge, cybercabTc, cybercabCat, openAiMath, openAiAgency, openAiWedding, ...background];

describe('computeMultiSourceConvergence', () => {
  test('groups the same event from different outlets, newest first', () => {
    const info = computeMultiSourceConvergence(FEED).get(cybercabTc.id)!;
    expect(info.sourcesCount).toBe(2);
    expect(info.sourceNames).toEqual(['The Verge', 'TechCrunch']);
    expect(info.articleIds).toEqual([cybercabVerge.id, cybercabTc.id]);
  });
  test('sharing a company or product is not the same story', () => {
    const map = computeMultiSourceConvergence(FEED);
    for (const article of [cybercabCat, openAiMath, openAiAgency, openAiWedding, ...background]) {
      expect(map.get(article.id)!.sourcesCount, article.title_en).toBe(1);
    }
  });
  test('one outlet repeating itself is not several sources', () => {
    const repeat = { ...cybercabTc, id: 'repeat', sourceName: 'The Verge' };
    const map = computeMultiSourceConvergence([cybercabVerge, repeat, ...background]);
    expect(map.get('repeat')!.sourcesCount).toBe(1);
  });
  test('coverage more than three days apart is not grouped', () => {
    const late = { ...cybercabTc, id: 'late', publishedAt: '2026-12-18T08:00:00.000Z' };
    expect(computeMultiSourceConvergence([cybercabVerge, late, ...background]).get('late')!.sourcesCount).toBe(1);
    const undated = { ...cybercabTc, id: 'undated', publishedAt: 'soon' };
    expect(computeMultiSourceConvergence([cybercabVerge, undated, ...background]).get('undated')!.sourcesCount).toBe(1);
  });
  test('has an entry for every article and accepts an empty list', () => {
    expect(computeMultiSourceConvergence(FEED).size).toBe(FEED.length);
    expect(computeMultiSourceConvergence([]).size).toBe(0);
  });
});

test('getEffectiveHotScore adds the coverage bonus and stays below 100', () => {
  const map = computeMultiSourceConvergence(FEED);
  expect(getEffectiveHotScore(cybercabTc, map)).toBe(56);
  expect(getEffectiveHotScore(openAiMath, map.get(openAiMath.id))).toBe(50);
  expect(getEffectiveHotScore({ ...cybercabTc, hotScore: 97 }, map)).toBe(99);
  expect(getEffectiveHotScore(cybercabTc)).toBe(50);
});

describe('convergenceFromGroups', () => {
  test('rebuilds the same result from ids alone', () => {
    const groups: string[][] = JSON.parse(JSON.stringify(findStoryGroups(FEED)));
    expect(convergenceFromGroups(FEED, groups)).toEqual(computeMultiSourceConvergence(FEED));
  });
  test('a group with one story left in the list is a single source', () => {
    const map = convergenceFromGroups([cybercabVerge, openAiMath], findStoryGroups(FEED));
    expect(map.get(cybercabVerge.id)!.sourcesCount).toBe(1);
    expect(map.size).toBe(2);
  });
});
