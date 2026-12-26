import { describe, expect, test } from 'vitest';
import type { NewsItem } from '../types/news';
import { DEFAULT_FILTERS, type FeedFilters } from './filters';
import { correctQuery, countFacets, filterArticles } from './search_engine';
import { topicKey } from './topics';

const NOW = new Date(2026, 11, 25, 12).getTime();
const HOUR = 3_600_000;
const hoursAgo = (hours: number) => new Date(NOW - hours * HOUR).toISOString();

function story(id: string, over: Partial<NewsItem> = {}): NewsItem {
  return {
    id, title_vi: id, title_en: id, originalTitle: id,
    summary_vi: ['x', 'y', 'z'], summary_en: ['x', 'y', 'z'],
    url: `https://example.com/${id}`, sourceName: 'GenK', sourceOrigin: 'vietnam',
    category: 'Mobile & Web', tags: [], hotScore: 50, readTimeMinutes: 4,
    publishedAt: hoursAgo(1), upvotes: 0, commentsCount: 0, ...over,
  };
}

const FEED: NewsItem[] = [
  story('hn', { title_en: 'Rust 1.99 released', title_vi: 'Rust 1.99 ra mắt', sourceName: 'Hacker News', sourceOrigin: 'global', category: 'Software Engineering', tags: ['Rust'], upvotes: 300, commentsCount: 40, hotScore: 81, readTimeMinutes: 6, publishedAt: hoursAgo(30) }),
  story('tt', { title_en: 'AI finds bugs', title_vi: 'Trí tuệ nhân tạo tìm lỗi', sourceName: 'Tuổi Trẻ', category: 'AI & Machine Learning', tags: ['OpenAI', 'AI'], readTimeMinutes: 3, publishedAt: hoursAgo(2) }),
  story('bc', { title_en: 'Zero trust networks', title_vi: 'Mạng zero trust', sourceName: 'BleepingComputer', sourceOrigin: 'global', category: 'Cybersecurity', tags: ['Okta'], authorName: 'Lawrence Abrams', summary_en: ['A zero day was patched', 'y', 'z'], publishedAt: hoursAgo(24 * 9) }),
  story('dv', { title_en: 'Learning OpenAI tools', title_vi: 'Học công cụ OpenAI', sourceName: 'Dev.to', sourceOrigin: 'global', category: 'Software Engineering', tags: ['Tools'], upvotes: 12, hotScore: 63, publishedAt: hoursAgo(24 * 45) }),
];

const reads = new Set(['hn']);
const saves = new Set(['tt', 'dv']);
const ctx = { isRead: (id: string) => reads.has(id), isSaved: (id: string) => saves.has(id), now: NOW };
const ids = (over: Partial<FeedFilters>, extra = {}) =>
  filterArticles(FEED, { ...DEFAULT_FILTERS, ...over }, { ...ctx, ...extra }).map((a) => a.id);
const q = (query: string) => ids({ query });

describe('query matching', () => {
  test('words match at word starts, in any field, all of them', () => {
    expect(q('rust')).toEqual(['hn']); // not "trust"
    expect(q('openai')).toEqual(['tt', 'dv']);
    expect(q('openai tuoi tre')).toEqual(['tt']); // tag + source name
    expect(q('openai rust')).toEqual([]);
  });
  test('ignores case and Vietnamese diacritics', () => {
    expect(q('TRI TUE')).toEqual(['tt']);
    expect(q('Trí Tuệ')).toEqual(['tt']);
  });
  test('category names work in both languages', () => {
    expect(q('an ninh mạng')).toEqual(['bc']);
    expect(q('cybersecurity')).toEqual(['bc']);
  });
  test('phrases are whole words in order', () => {
    expect(q('"zero day"')).toEqual(['bc']);
    expect(q('"day zero"')).toEqual([]);
    expect(q('"open"')).toEqual([]);
  });
  test('exclusion and OR', () => {
    expect(q('openai -tools')).toEqual(['tt']);
    expect(q('rust OR okta')).toEqual(['hn', 'bc']);
    expect(q('-source:genk -openai')).toEqual(['hn', 'bc']);
  });
  test.each([
    ['source:hacker', 'nguồn:"hacker news"', ['hn']],
    ['tag:okta', 'thẻ:okta', ['bc']],
    ['cat:software', 'mục:"kỹ thuật"', ['hn', 'dv']],
    ['author:abrams', 'tác giả:abrams', ['bc']],
    ['is:unread', 'là:"chưa đọc"', ['tt', 'bc', 'dv']],
    ['is:read', 'là:đã-đọc', ['hn']],
    ['is:saved', 'là:đã-lưu', ['tt', 'dv']],
    ['points:>100', 'điểm:>100', ['hn']],
    ['points:<=12', 'điểm:<=12', ['tt', 'bc', 'dv']],
    ['time:<4', 'phút:<4', ['tt']],
    ['after:2026-12-24', 'từ:24/12/2026', ['tt', 'hn']],
    ['before:2026-12-20', 'đến:20/12/2026', ['bc', 'dv']],
  ])('%s and %s', (en, vi, expected) => {
    expect(q(en).sort()).toEqual([...expected].sort());
    expect(q(vi)).toEqual(q(en));
  });
  test('short tag values match whole words: tag:ai is not AirPods', () => {
    const feed = [story('pods', { tags: ['AirPods', 'Aikido'] }), story('ai', { tags: ['AI agents'] })];
    expect(filterArticles(feed, { ...DEFAULT_FILTERS, query: 'tag:ai' }, ctx).map((a) => a.id)).toEqual(['ai']);
  });
});

describe('typo fallback', () => {
  test('one typo in a long word is corrected only when the word matches nothing', () => {
    expect(correctQuery(FEED, 'opneai tools', NOW)).toBe('openai tools');
    expect(q('opneai')).toEqual(['tt', 'dv']);
    expect(q('bleepingcomputr')).toEqual(['bc']);
  });
  test('leaves short words, phrases, exclusions and matching words alone', () => {
    for (const raw of ['rusk', '"opneai"', '-opneai', 'openai', 'source:genx', 'zzzzzzz', '']) expect(correctQuery(FEED, raw, NOW), raw).toBeNull();
  });
  test('a word that matches elsewhere is not corrected because a filter hides it', () => {
    expect(ids({ query: 'openai', categories: ['Cybersecurity'] })).toEqual([]);
  });
});

describe('panel filters', () => {
  test('several values in one group widen, groups narrow', () => {
    expect(ids({ categories: ['Cybersecurity', 'Software Engineering'] })).toEqual(['hn', 'bc']);
    expect(ids({ categories: ['Cybersecurity', 'Software Engineering'], sources: ['Hacker News'] })).toEqual(['hn']);
    expect(ids({ tags: ['rust', 'Okta'] })).toEqual(['hn', 'bc']);
    expect(ids({ origin: 'vietnam' })).toEqual(['tt']);
    expect(ids({ discussed: true })).toEqual(['hn']);
  });
  test('reading length', () => {
    expect(ids({ length: 'short' })).toEqual(['tt']);
    expect(ids({ length: 'medium' })).toEqual(['bc']);
    expect(ids({ length: 'long' })).toEqual(['hn']);
  });
  test('status', () => {
    expect(ids({ status: 'read' })).toEqual(['hn']);
    expect(ids({ status: 'unread' })).toEqual(['tt', 'bc']);
  });
  test('the plain feed hides stories older than 30 days; searching, saved and dates reach them', () => {
    expect(ids({})).not.toContain('dv');
    expect(q('"learning openai"')).toEqual(['dv']);
    expect(ids({ status: 'saved' })).toEqual(['tt', 'dv']);
    expect(ids({ from: '2026-11-01', to: '2026-11-30' })).toEqual(['dv']);
  });
  test('time range also applies while searching', () => {
    expect(ids({ query: 'openai', time: '24h' })).toEqual(['tt']);
    expect(ids({ time: '7d' })).toEqual(['tt', 'hn']);
  });
  test('dates are inclusive local days and replace the time range', () => {
    const feed = [story('start', { publishedAt: new Date(2026, 11, 20, 0, 0).toISOString() }), story('end', { publishedAt: new Date(2026, 11, 21, 23, 59).toISOString() }), story('next', { publishedAt: new Date(2026, 11, 22, 0, 0).toISOString() })];
    const run = (over: Partial<FeedFilters>) => filterArticles(feed, { ...DEFAULT_FILTERS, ...over }, ctx).map((a) => a.id);
    expect(run({ from: '2026-12-20', to: '2026-12-21', time: '24h' })).toEqual(['end', 'start']);
    expect(run({ from: '2026-12-21' })).toEqual(['next', 'end']);
    expect(run({ to: '2026-12-20' })).toEqual(['start']);
  });
});

describe('ordering', () => {
  const ranked = [
    story('summary', { summary_en: ['about kubernetes', 'y', 'z'], publishedAt: hoursAgo(1) }),
    story('source', { sourceName: 'Kubernetes Blog', publishedAt: hoursAgo(2) }),
    story('tag', { tags: ['Kubernetes'], publishedAt: hoursAgo(3) }),
    story('title-old', { title_en: 'Kubernetes 2.0', publishedAt: hoursAgo(50) }),
    story('title-new', { title_en: 'Kubernetes 2.1', publishedAt: hoursAgo(40) }),
    story('prefix', { title_en: 'Kubernetesque things', publishedAt: hoursAgo(1) }),
  ];
  const order = (over: Partial<FeedFilters>) => filterArticles(ranked, { ...DEFAULT_FILTERS, query: 'kubernetes', ...over }, ctx).map((a) => a.id);

  test('relevance: title, tag, source, summary, then newest; whole words first', () => {
    expect(order({ sort: 'relevance' })).toEqual(['title-new', 'title-old', 'prefix', 'tag', 'source', 'summary']);
  });
  test('latest ignores relevance, relevance without words is latest', () => {
    expect(order({ sort: 'latest' })[0]).toBe('summary');
    expect(order({ sort: 'relevance', query: 'after:2026-12-01' })).toEqual(order({ sort: 'latest', query: 'after:2026-12-01' }));
  });
  test('discussed puts real engagement first', () => {
    expect(ids({ sort: 'discussed', query: 'before:2027' })).toEqual(['hn', 'dv', 'tt', 'bc']);
  });
  test('does not reorder the input array', () => {
    const before = ranked.map((a) => a.id);
    order({ sort: 'relevance' });
    expect(ranked.map((a) => a.id)).toEqual(before);
  });
});

describe('countFacets', () => {
  const facets = (over: Partial<FeedFilters>) => countFacets(FEED, { ...DEFAULT_FILTERS, ...over }, ctx);

  test('counts each option with the other groups applied', () => {
    const f = facets({ categories: ['Software Engineering'] });
    expect(f.total).toBe(1);
    expect(f.categories).toEqual({ 'Software Engineering': 1, 'AI & Machine Learning': 1, Cybersecurity: 1 });
    expect(f.sources).toEqual({ 'Hacker News': 1 });
    expect(f.origin).toEqual({ all: 1, vietnam: 0, global: 1 });
    expect(f.discussed).toBe(1);
  });
  test('every count equals the result of choosing that option', () => {
    const cases: Array<Partial<FeedFilters>> = [{}, { query: 'openai' }, { status: 'saved' }, { from: '2026-12-20' }, { categories: ['Cybersecurity'], length: 'medium' }];
    for (const base of cases) {
      const f = facets(base);
      const size = (over: Partial<FeedFilters>) => ids({ ...base, ...over }).length;
      expect(f.total).toBe(size({}));
      for (const time of ['all', '24h', '7d'] as const) expect(f.time[time]).toBe(size({ time, from: null, to: null }));
      for (const status of ['all', 'unread', 'read', 'saved'] as const) expect(f.status[status]).toBe(size({ status }));
      for (const length of ['all', 'short', 'medium', 'long'] as const) expect(f.length[length]).toBe(size({ length }));
      for (const origin of ['all', 'vietnam', 'global'] as const) expect(f.origin[origin]).toBe(size({ origin }));
      for (const s of FEED.map((a) => a.sourceName)) expect(f.sources[s] ?? 0).toBe(size({ sources: [s] }));
      for (const tag of ['Rust', 'OpenAI', 'openai', 'Okta']) expect(f.tags[topicKey(tag)] ?? 0).toBe(size({ tags: [tag] }));
      expect(f.discussed).toBe(size({ discussed: true }));
    }
  });
});

describe('muted sources', () => {
  const muted = { mutedSources: ['Tuổi Trẻ', 'Dev.to'] };
  const allFacets = (over: Partial<FeedFilters>) => countFacets(FEED, { ...DEFAULT_FILTERS, ...over }, { ...ctx, ...muted });

  test('are left out of the feed, category tabs and topics', () => {
    expect(ids({}, muted)).toEqual(['hn', 'bc']);
    expect(ids({ categories: ['AI & Machine Learning'] }, muted)).toEqual([]);
    expect(ids({ tags: ['openai', 'Rust'] }, muted)).toEqual(['hn']);
  });
  test('come back for a text search, a chosen source and saved stories', () => {
    expect(ids({ query: 'openai' }, muted)).toEqual(['tt', 'dv']);
    expect(ids({ sources: ['Tuổi Trẻ'] }, muted)).toEqual(['tt']);
    expect(ids({ status: 'saved' }, muted)).toEqual(['tt', 'dv']);
  });
  test('counts say what each choice would show', () => {
    const counts = allFacets({});
    expect(counts.total).toBe(2);
    expect(counts.sources).toEqual({ 'Hacker News': 1, 'Tuổi Trẻ': 1, BleepingComputer: 1 });
    expect(counts.status).toEqual({ all: 2, unread: 1, read: 1, saved: 2 });
  });
});
