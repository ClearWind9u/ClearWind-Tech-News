import { DEFAULT_TIME_FILTER, isTimeFilterOption, type TimeFilterOption } from '../types/news';

export type OriginFilter = 'all' | 'vietnam' | 'global';
export type SortFilter = 'latest' | 'trending' | 'relevance' | 'discussed';
export type StatusFilter = 'all' | 'unread' | 'read' | 'saved';
export type LengthFilter = 'all' | 'short' | 'medium' | 'long';

/** Every parameter that narrows or orders the feed. One object, shared by the feed, the search panel and the URL. */
export interface FeedFilters {
  /** Free text; may contain operators (source:, tag:, "phrase", -word…), see lib/search_query.ts. */
  query: string;
  categories: string[];
  sources: string[];
  tags: string[];
  origin: OriginFilter;
  time: TimeFilterOption;
  /** Inclusive local dates, YYYY-MM-DD; when set they replace `time`. */
  from: string | null;
  to: string | null;
  status: StatusFilter;
  length: LengthFilter;
  /** Only stories with a public discussion (points or comments at the source). */
  discussed: boolean;
  sort: SortFilter;
}

export const DEFAULT_FILTERS: FeedFilters = {
  query: '',
  categories: [],
  sources: [],
  tags: [],
  origin: 'all',
  time: DEFAULT_TIME_FILTER,
  from: null,
  to: null,
  status: 'all',
  length: 'all',
  discussed: false,
  sort: 'latest',
};

const ORIGINS: readonly OriginFilter[] = ['all', 'vietnam', 'global'];
const SORTS: readonly SortFilter[] = ['latest', 'trending', 'relevance', 'discussed'];
const STATUSES: readonly StatusFilter[] = ['all', 'unread', 'read', 'saved'];
const LENGTHS: readonly LengthFilter[] = ['all', 'short', 'medium', 'long'];

function oneOf<T extends string>(value: string | null, options: readonly T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

function parseDate(value: string | null): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return !isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : null;
}

const list = (params: URLSearchParams, key: string) =>
  Array.from(new Set(params.getAll(key).map((v) => v.trim()).filter(Boolean)));

/** Reads filters from the URL; missing or invalid values fall back to the defaults. */
export function readFilters(params: URLSearchParams): FeedFilters {
  const time = params.get('time');
  // `unread=1` and `sort=unread` are older forms of status=unread; shared links must keep working.
  const legacyUnread = params.get('unread') === '1' || params.get('sort') === 'unread';
  return {
    query: params.get('q') ?? '',
    categories: list(params, 'category').filter((c) => c !== 'all'),
    sources: list(params, 'source'),
    tags: list(params, 'tag'),
    origin: oneOf(params.get('origin'), ORIGINS, 'all'),
    time: isTimeFilterOption(time) ? time : DEFAULT_TIME_FILTER,
    from: parseDate(params.get('from')),
    to: parseDate(params.get('to')),
    status: legacyUnread ? 'unread' : oneOf(params.get('status'), STATUSES, 'all'),
    length: oneOf(params.get('length'), LENGTHS, 'all'),
    discussed: params.get('discussed') === '1',
    sort: oneOf(params.get('sort'), SORTS, 'latest'),
  };
}

/** Page number in the URL; missing or invalid means the first page. */
export function readPage(params: URLSearchParams): number {
  const page = params.get('page') ?? '';
  return /^[1-9]\d*$/.test(page) ? Number(page) : 1;
}

/** Writes only non-default values, so the plain feed keeps a clean URL. */
export function writeFilters(filters: FeedFilters, params = new URLSearchParams()): URLSearchParams {
  if (filters.query.trim()) params.set('q', filters.query.trim());
  for (const value of filters.categories) params.append('category', value);
  for (const value of filters.sources) params.append('source', value);
  for (const value of filters.tags) params.append('tag', value);
  if (filters.origin !== 'all') params.set('origin', filters.origin);
  if (filters.time !== DEFAULT_TIME_FILTER) params.set('time', filters.time);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  if (filters.status !== 'all') params.set('status', filters.status);
  if (filters.length !== 'all') params.set('length', filters.length);
  if (filters.discussed) params.set('discussed', '1');
  if (filters.sort !== 'latest') params.set('sort', filters.sort);
  return params;
}

/** Number of active narrowing choices (sort excluded), for the badge on the filter button. */
export function countActiveFilters(f: FeedFilters): number {
  return (
    f.categories.length + f.sources.length + f.tags.length +
    Number(f.query.trim() !== '') + Number(f.origin !== 'all') +
    Number(f.from !== null || f.to !== null || f.time !== DEFAULT_TIME_FILTER) +
    Number(f.status !== 'all') + Number(f.length !== 'all') + Number(f.discussed)
  );
}

/** Adds the value when absent, removes it when present. */
export function toggleValue(values: readonly string[], value: string): string[] {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
}
