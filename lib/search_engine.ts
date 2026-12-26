import { getCategoryLabel, type NewsItem } from '../types/news';
import type { FeedFilters, LengthFilter, StatusFilter } from './filters';
import { isShortTag, parseQuery, type Clause, type CompareOp, type Match } from './search_query';
import { indexOfWord, normalizeVietnamese } from './search_utils';

export interface SearchContext {
  isRead: (id: string) => boolean;
  isSaved: (id: string) => boolean;
  /** Hidden from the feed, but not from a text search, a chosen source or the saved stories. */
  mutedSources?: readonly string[];
  /** Epoch ms used by the time filters; defaults to the current time. */
  now?: number;
}

export interface FacetCounts {
  /** Stories matching every filter. */
  total: number;
  /** Per option: stories matching it with all other groups applied. Options without stories are absent. */
  categories: Record<string, number>;
  sources: Record<string, number>;
  /** By topicKey: spellings of one topic share a count. */
  tags: Record<string, number>;
  origin: Record<FeedFilters['origin'], number>;
  time: Record<FeedFilters['time'], number>;
  status: Record<StatusFilter, number>;
  length: Record<LengthFilter, number>;
  discussed: number;
}

const HOUR_MS = 3_600_000;
const TIME_WINDOW_MS = { '24h': 24 * HOUR_MS, '7d': 7 * 24 * HOUR_MS } as const;
/** "Any time" still hides older stories, so the plain feed stays about current news. */
const FEED_WINDOW_MS = 30 * 24 * HOUR_MS;

/** Points for a query word per field (whole word, start of a longer word). A title hit beats all others together. */
const RELEVANCE = { title: [27, 18], tags: [9, 6], source: [3, 2], summary: [1, 0.5] } as const;
type TextField = keyof typeof RELEVANCE;
const TEXT_FIELDS = Object.keys(RELEVANCE) as TextField[];

const MIN_TYPO_LENGTH = 5;

interface IndexedArticle {
  article: NewsItem;
  publishedAt: number;
  points: number;
  text: Record<TextField, string>;
  sourceName: string;
  authorName: string;
  category: string;
  tags: string[];
}

// Normalizing the whole feed on every keystroke would be the slow part, so each story is prepared once.
const indexCache = new WeakMap<NewsItem, IndexedArticle>();
const vocabularyCache = new WeakMap<readonly NewsItem[], Map<string, number>>();

/** Values are separated by line breaks so a phrase never matches across two of them. */
const normalizeAll = (values: ReadonlyArray<string | undefined>) =>
  values.filter(Boolean).map((v) => normalizeVietnamese(v!).replace(/\s+/g, ' ')).join('\n');

/** Longer Vietnamese names that readers type; the labels on screen are shorter. */
const CATEGORY_KEYWORDS: Record<string, string> = {
  'AI & Machine Learning': 'Trí tuệ nhân tạo',
  'Software Engineering': 'Kỹ thuật phần mềm',
  Cybersecurity: 'An ninh mạng',
  'DevOps & Cloud': 'Điện toán đám mây',
  'Mobile & Web': 'Lập trình Web & Mobile',
  'Tech Trends & Startups': 'Xu hướng công nghệ',
};

function indexArticle(article: NewsItem): IndexedArticle {
  const cached = indexCache.get(article);
  if (cached) return cached;
  const category = normalizeAll([article.category, getCategoryLabel(article.category, 'vi'), getCategoryLabel(article.category, 'en'), CATEGORY_KEYWORDS[article.category]]);
  const tags = article.tags.map((tag) => normalizeAll([tag]));
  const indexed: IndexedArticle = {
    article,
    publishedAt: Date.parse(article.publishedAt),
    points: article.upvotes,
    text: {
      title: normalizeAll([article.title_vi, article.title_en, article.originalTitle]),
      tags: tags.join('\n'),
      source: `${normalizeAll([article.sourceName, article.authorName])}\n${category}`,
      summary: normalizeAll([...article.summary_vi, ...article.summary_en]),
    },
    sourceName: normalizeAll([article.sourceName]),
    authorName: normalizeAll([article.authorName]),
    category,
    tags,
  };
  indexCache.set(article, indexed);
  return indexed;
}

/** How `value` occurs in normalized text: as a whole word somewhere, only at the start of longer words, or not at all. */
function findWord(text: string, value: string): 'whole' | 'prefix' | null {
  let found: 'prefix' | null = null;
  for (let hit = indexOfWord(text, value); hit; hit = indexOfWord(text, value, hit.index + 1)) {
    if (hit.isWhole) return 'whole';
    found = 'prefix';
  }
  return found;
}

function compare(actual: number, op: CompareOp, expected: number): boolean {
  switch (op) {
    case '<': return actual < expected;
    case '<=': return actual <= expected;
    case '>': return actual > expected;
    case '>=': return actual >= expected;
    default: return actual === expected;
  }
}

function hasStatus(id: string, status: StatusFilter, ctx: SearchContext): boolean {
  switch (status) {
    case 'unread': return !ctx.isRead(id);
    case 'read': return ctx.isRead(id);
    case 'saved': return ctx.isSaved(id);
    default: return true;
  }
}

function matches(item: IndexedArticle, match: Match, ctx: SearchContext): boolean {
  switch (match.field) {
    case 'text':
      return TEXT_FIELDS.some((field) => {
        const hit = findWord(item.text[field], match.value);
        return match.phrase ? hit === 'whole' : hit !== null;
      });
    case 'source': return findWord(item.sourceName, match.value) !== null;
    case 'author': return findWord(item.authorName, match.value) !== null;
    case 'cat': return findWord(item.category, match.value) !== null;
    case 'tag': return item.tags.some((tag) => {
      const hit = findWord(tag, match.value);
      return hit === 'whole' || (hit === 'prefix' && !isShortTag(match.value));
    });
    case 'after': return item.publishedAt >= match.value;
    case 'before': return item.publishedAt < match.value;
    case 'is': return hasStatus(item.article.id, match.value, ctx);
    case 'points': return compare(item.points, match.op, match.value);
    case 'time': return compare(item.article.readTimeMinutes, match.op, match.value);
  }
}

const matchesClauses = (item: IndexedArticle, clauses: readonly Clause[], ctx: SearchContext) =>
  clauses.every((clause) => clause.some((term) => matches(item, term.match, ctx) !== term.negated));

function relevance(item: IndexedArticle, clauses: readonly Clause[]): number {
  let score = 0;
  for (const { negated, match } of clauses.flat()) {
    if (negated || match.field !== 'text') continue;
    for (const field of TEXT_FIELDS) {
      const hit = findWord(item.text[field], match.value);
      if (hit) score += RELEVANCE[field][hit === 'whole' ? 0 : 1];
    }
  }
  return score;
}

/** Every word of the feed with the number of stories using it. */
function vocabularyOf(articles: readonly NewsItem[]): Map<string, number> {
  const cached = vocabularyCache.get(articles);
  if (cached) return cached;
  const vocabulary = new Map<string, number>();
  for (const article of articles) {
    const { text } = indexArticle(article);
    const words = new Set(TEXT_FIELDS.flatMap((field) => text[field].match(/[a-z0-9]+/g) ?? []));
    words.forEach((word) => vocabulary.set(word, (vocabulary.get(word) ?? 0) + 1));
  }
  vocabularyCache.set(articles, vocabulary);
  return vocabulary;
}

/** Does the slow one-time work (normalizing, collecting words) before the first keystroke needs it. */
export function prepareSearch(articles: readonly NewsItem[]): void {
  vocabularyOf(articles);
}

/** One letter added, missing, changed, or two neighbours swapped. */
function isOneTypoApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB--; }
  const [restA, restB] = [a.slice(start, endA), b.slice(start, endB)];
  if (restA.length <= 1 && restB.length <= 1) return true;
  return restA.length === 2 && restB.length === 2 && restA[0] === restB[1] && restA[1] === restB[0];
}

/** Replaces words nobody uses by the most used word one typo away. Returns the corrected words, keyed by the typed one. */
function findCorrections(articles: readonly NewsItem[], clauses: readonly Clause[]): Map<string, string> {
  const corrections = new Map<string, string>();
  for (const { negated, match } of clauses.flat()) {
    if (negated || match.field !== 'text' || match.phrase) continue;
    if (match.value.length < MIN_TYPO_LENGTH || !/^[a-z0-9]+$/.test(match.value)) continue;
    if (articles.some((a) => TEXT_FIELDS.some((field) => findWord(indexArticle(a).text[field], match.value)))) continue;
    let best: string | null = null;
    let bestCount = 0;
    vocabularyOf(articles).forEach((count, word) => {
      if (count > bestCount && isOneTypoApart(match.value, word)) {
        best = word;
        bestCount = count;
      }
    });
    if (best) corrections.set(match.value, best);
  }
  return corrections;
}

function parseCorrected(articles: readonly NewsItem[], query: string, now: number): Clause[] {
  const clauses = parseQuery(query, now);
  const corrections = findCorrections(articles, clauses);
  if (corrections.size === 0) return clauses;
  return clauses.map((clause) =>
    clause.map((term) => {
      const corrected = !term.negated && term.match.field === 'text' && !term.match.phrase && corrections.get(term.match.value);
      return corrected ? { ...term, match: { ...term.match, value: corrected } as Match } : term;
    })
  );
}

/** The query as it is really searched when a word had a typo ("opneai" → "openai"), otherwise null. */
export function correctQuery(articles: readonly NewsItem[], query: string, now: number = Date.now()): string | null {
  const corrections = findCorrections(articles, parseQuery(query, now));
  if (corrections.size === 0) return null;
  return query.replace(/[A-Za-z0-9\u00c0-\u1eff]+/g, (word) => corrections.get(normalizeVietnamese(word)) ?? word);
}

type Group = 'query' | 'categories' | 'sources' | 'tags' | 'origin' | 'time' | 'status' | 'length' | 'discussed';

const lengthOf = (minutes: number): Exclude<LengthFilter, 'all'> => (minutes <= 3 ? 'short' : minutes <= 5 ? 'medium' : 'long');
const isDiscussed = (article: NewsItem) => article.upvotes > 0 || article.commentsCount > 0;

/** Local midnight of a YYYY-MM-DD day, `offset` days later. */
function dayStart(day: string, offset = 0): number {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date + offset).getTime();
}

/** One predicate per filter group, so the feed and the facet counts can never disagree. */
function createPredicates(articles: readonly NewsItem[], filters: FeedFilters, ctx: SearchContext) {
  const now = ctx.now ?? Date.now();
  const clauses = parseCorrected(articles, filters.query, now);
  const categories = new Set(filters.categories);
  const sources = new Set(filters.sources);
  const tags = new Set(filters.tags.map((tag) => normalizeAll([tag])));
  const from = filters.from ? dayStart(filters.from) : null;
  const to = filters.to ? dayStart(filters.to, 1) : null;

  const isInTime = (item: IndexedArticle, time: FeedFilters['time'], status: StatusFilter): boolean => {
    const age = now - item.publishedAt;
    if (time !== 'all') return !(age > TIME_WINDOW_MS[time]);
    // Old stories stay reachable for readers who search for them or saved them.
    return clauses.length > 0 || status === 'saved' || !(age > FEED_WINDOW_MS);
  };
  const isFromSource = ({ article }: IndexedArticle, status: StatusFilter): boolean => {
    if (sources.size > 0) return sources.has(article.sourceName);
    return clauses.length > 0 || status === 'saved' || !ctx.mutedSources?.includes(article.sourceName);
  };
  const isInRange = (item: IndexedArticle, status: StatusFilter): boolean => {
    if (from === null && to === null) return isInTime(item, filters.time, status);
    return (from === null || item.publishedAt >= from) && (to === null || item.publishedAt < to);
  };

  const groups: Record<Group, (item: IndexedArticle) => boolean> = {
    query: (item) => matchesClauses(item, clauses, ctx),
    categories: ({ article }) => categories.size === 0 || categories.has(article.category),
    sources: (item) => isFromSource(item, filters.status),
    tags: (item) => tags.size === 0 || item.tags.some((tag) => tags.has(tag)),
    origin: ({ article }) => filters.origin === 'all' || article.sourceOrigin === filters.origin,
    time: (item) => isInRange(item, filters.status),
    status: ({ article }) => hasStatus(article.id, filters.status, ctx),
    length: ({ article }) => filters.length === 'all' || lengthOf(article.readTimeMinutes) === filters.length,
    discussed: ({ article }) => !filters.discussed || isDiscussed(article),
  };
  return { groups, clauses, isInTime, isInRange, isFromSource };
}

const byNewest = (a: IndexedArticle, b: IndexedArticle) => (b.publishedAt || 0) - (a.publishedAt || 0);

/** Narrows and orders the feed. `trending` comes back newest first; the caller reorders it. */
export function filterArticles(articles: readonly NewsItem[], filters: FeedFilters, ctx: SearchContext): NewsItem[] {
  const { groups, clauses } = createPredicates(articles, filters, ctx);
  const predicates = Object.values(groups);
  const found = articles.map(indexArticle).filter((item) => predicates.every((matchesGroup) => matchesGroup(item))).sort(byNewest);

  if (filters.sort === 'relevance') {
    const scores = new Map(found.map((item) => [item, relevance(item, clauses)]));
    found.sort((a, b) => scores.get(b)! - scores.get(a)! || byNewest(a, b));
  } else if (filters.sort === 'discussed') {
    found.sort((a, b) => b.article.hotScore - a.article.hotScore || byNewest(a, b));
  }
  return found.map((item) => item.article);
}

/** Live numbers for the filter panel. */
export function countFacets(articles: readonly NewsItem[], filters: FeedFilters, ctx: SearchContext): FacetCounts {
  const { groups, isInTime, isInRange, isFromSource } = createPredicates(articles, filters, ctx);
  const names = Object.keys(groups) as Group[];
  const counts: FacetCounts = {
    total: 0, categories: {}, sources: {}, tags: {},
    origin: { all: 0, vietnam: 0, global: 0 },
    time: { all: 0, '24h': 0, '7d': 0 },
    status: { all: 0, unread: 0, read: 0, saved: 0 },
    length: { all: 0, short: 0, medium: 0, long: 0 },
    discussed: 0,
  };
  const add = (record: Record<string, number>, key: string) => { record[key] = (record[key] ?? 0) + 1; };

  for (const article of articles) {
    const item = indexArticle(article);
    const failed = names.filter((name) => !groups[name](item));
    if (failed.length === 0) counts.total++;

    // Statuses first: "saved" also lifts the 30-day window and shows muted sources, so those groups depend on it.
    if (failed.every((name) => name === 'status' || name === 'time' || name === 'sources')) {
      for (const status of ['all', 'unread', 'read', 'saved'] as const) {
        if (hasStatus(article.id, status, ctx) && isInRange(item, status) && isFromSource(item, status)) counts.status[status]++;
      }
    }
    if (failed.length > 1) continue;
    const isOpen = (name: Group) => failed.length === 0 || failed[0] === name;
    if (isOpen('categories')) add(counts.categories, article.category);
    if (isOpen('sources')) add(counts.sources, article.sourceName);
    if (isOpen('tags')) new Set(item.tags).forEach((key) => add(counts.tags, key));
    if (isOpen('origin')) {
      counts.origin.all++;
      counts.origin[article.sourceOrigin]++;
    }
    if (isOpen('time')) {
      for (const time of ['all', '24h', '7d'] as const) if (isInTime(item, time, filters.status)) counts.time[time]++;
    }
    if (isOpen('length')) {
      counts.length.all++;
      counts.length[lengthOf(article.readTimeMinutes)]++;
    }
    if (isOpen('discussed') && isDiscussed(article)) counts.discussed++;
  }
  return counts;
}
