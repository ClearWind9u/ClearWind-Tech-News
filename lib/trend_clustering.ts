import type { NewsItem } from '../types/news';
import { normalizeVietnamese } from './search_utils';

export interface MultiSourceInfo {
  /** Different outlets covering the same story; 1 when nobody else has it. */
  sourcesCount: number;
  sourceNames: string[];
  /** Every article about the story, this one included, newest first. */
  articleIds: string[];
  boostScore: number;
}

/** Follow-ups later than this are usually a new development, not the same story. */
const MAX_GAP_MS = 3 * 24 * 3_600_000;
/**
 * Minimum similarity, calibrated by eye on data/news.json. Pairs about the same event score 0.33-0.55;
 * pairs that only share a company or a product mostly stay below 0.25. Missing a pair is fine, a wrong badge is not.
 */
const MIN_SIMILARITY = 0.33;

/** Term weights: names in titles and tags identify an event better than words in the summary. */
const FIELD_WEIGHTS = { titleEn: 3, tags: 2, titleVi: 1.5, summary: 1 };

const BOOST_BY_SOURCES: Record<number, number> = { 1: 0, 2: 6, 3: 10 };
const MAX_BOOST = 14;

function words(text: string): string[] {
  return normalizeVietnamese(text).match(/[a-z0-9]+(?:[.-][a-z0-9]+)*/g) ?? [];
}

function termWeights(article: NewsItem): Map<string, number> {
  const weights = new Map<string, number>();
  const add = (text: string, weight: number) => {
    for (const word of words(text)) weights.set(word, (weights.get(word) ?? 0) + weight);
  };
  add(article.title_en, FIELD_WEIGHTS.titleEn);
  add(article.tags.join(' '), FIELD_WEIGHTS.tags);
  add(article.title_vi, FIELD_WEIGHTS.titleVi);
  add(article.summary_en.join(' '), FIELD_WEIGHTS.summary);
  return weights;
}

/** Unit TF-IDF vectors: a word used by many stories ("AI", "OpenAI") counts for little, a rare one for a lot. */
function buildVectors(articles: readonly NewsItem[]): Array<Map<string, number>> {
  const bags = articles.map(termWeights);
  const documentCount = new Map<string, number>();
  for (const bag of bags) bag.forEach((_, word) => documentCount.set(word, (documentCount.get(word) ?? 0) + 1));

  return bags.map((bag) => {
    const vector = new Map<string, number>();
    let squared = 0;
    bag.forEach((weight, word) => {
      const value = (1 + Math.log(weight)) * Math.log(articles.length / documentCount.get(word)!);
      vector.set(word, value);
      squared += value * value;
    });
    const length = Math.sqrt(squared) || 1;
    vector.forEach((value, word) => vector.set(word, value / length));
    return vector;
  });
}

function similarity(a: Map<string, number>, b: Map<string, number>): number {
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  let sum = 0;
  small.forEach((value, word) => {
    const other = large.get(word);
    if (other !== undefined) sum += value * other;
  });
  return sum;
}

/** Groups of article indexes about one story, each covered by at least two outlets. */
function groupStories(articles: readonly NewsItem[]): number[][] {
  const vectors = buildVectors(articles);
  const times = articles.map((a) => Date.parse(a.publishedAt));
  const pairs: Array<{ a: number; b: number; score: number }> = [];
  for (let a = 0; a < articles.length; a++) {
    for (let b = a + 1; b < articles.length; b++) {
      if (articles[a].sourceName === articles[b].sourceName) continue;
      if (!(Math.abs(times[a] - times[b]) <= MAX_GAP_MS)) continue; // also skips unreadable dates
      const score = similarity(vectors[a], vectors[b]);
      if (score >= MIN_SIMILARITY) pairs.push({ a, b, score });
    }
  }
  pairs.sort((x, y) => y.score - x.score);

  // Merge from the most similar pair down. Comparing whole groups (average, not best pair) stops chains
  // where A resembles B and B resembles C but A and C are different stories.
  const groupOf = new Map<number, number[]>();
  for (const { a, b } of pairs) {
    const groupA = groupOf.get(a) ?? [a];
    const groupB = groupOf.get(b) ?? [b];
    if (groupA === groupB) continue;
    let total = 0;
    for (const i of groupA) for (const j of groupB) total += similarity(vectors[i], vectors[j]);
    if (total / (groupA.length * groupB.length) < MIN_SIMILARITY) continue;
    const merged = [...groupA, ...groupB];
    for (const i of merged) groupOf.set(i, merged);
  }
  return Array.from(new Set(groupOf.values()));
}

/**
 * Finds stories covered by several outlets within a few days, by comparing titles, tags and summaries.
 * Server only: about half a second for 1,000 stories. The browser gets the ids and uses `convergenceFromGroups`.
 */
export function findStoryGroups(articles: readonly NewsItem[]): string[][] {
  return groupStories(articles).map((group) => group.map((index) => articles[index].id));
}

/** An entry for every article id. Members that are not in `articles` are ignored. */
export function convergenceFromGroups(articles: readonly NewsItem[], groups: readonly string[][]): Map<string, MultiSourceInfo> {
  const byId = new Map(articles.map((article) => [article.id, article]));
  const result = new Map<string, MultiSourceInfo>();
  for (const article of articles) {
    result.set(article.id, { sourcesCount: 1, sourceNames: [article.sourceName], articleIds: [article.id], boostScore: 0 });
  }
  for (const group of groups) {
    const members = group
      .flatMap((id) => byId.get(id) ?? [])
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    const sourceNames = Array.from(new Set(members.map((a) => a.sourceName)));
    if (sourceNames.length < 2) continue;
    const info: MultiSourceInfo = {
      sourcesCount: sourceNames.length,
      sourceNames,
      articleIds: members.map((a) => a.id),
      boostScore: BOOST_BY_SOURCES[sourceNames.length] ?? MAX_BOOST,
    };
    for (const article of members) result.set(article.id, info);
  }
  return result;
}

/** Ranking score for "trending": real engagement plus a bonus for stories several outlets cover. */
export function getEffectiveHotScore(
  article: NewsItem,
  infoOrMap?: MultiSourceInfo | Map<string, MultiSourceInfo>
): number {
  const info = infoOrMap instanceof Map ? infoOrMap.get(article.id) : infoOrMap;
  return Math.min(99, article.hotScore + (info?.boostScore ?? 0));
}
