import { normalizeVietnamese } from './search_utils';
import type { StatusFilter } from './filters';

export type CompareOp = '<' | '<=' | '=' | '>=' | '>';

export type Match =
  | { field: 'text'; value: string; phrase: boolean }
  | { field: 'source' | 'tag' | 'cat' | 'author'; value: string }
  /** Epoch ms: stories at or after `after`, strictly earlier than `before`. */
  | { field: 'after' | 'before'; value: number }
  | { field: 'is'; value: Exclude<StatusFilter, 'all'> }
  | { field: 'points' | 'time'; op: CompareOp; value: number };

export interface Term {
  negated: boolean;
  match: Match;
}
/** Alternatives: one of them must hold. A query is a list of clauses that must all hold. */
export type Clause = Term[];

type Field = Match['field'];

/** Aliases without diacritics, so "nguồn:" and "nguon:" are the same operator. */
const OPERATORS: Record<string, Exclude<Field, 'text'>> = {
  source: 'source', nguon: 'source',
  tag: 'tag', the: 'tag',
  cat: 'cat', category: 'cat', muc: 'cat', 'chuyen muc': 'cat',
  author: 'author', 'tac gia': 'author',
  after: 'after', tu: 'after',
  before: 'before', den: 'before',
  is: 'is', la: 'is',
  points: 'points', diem: 'points',
  time: 'time', phut: 'time',
};

const STATUS_WORDS: Record<string, Exclude<StatusFilter, 'all'>> = {
  unread: 'unread', 'chua doc': 'unread',
  read: 'read', 'da doc': 'read',
  saved: 'saved', 'da luu': 'saved',
};

const QUOTES = /["“”„]/;
/** A letter or digit of any script; lone punctuation (a dash in a pasted title) is not searched. */
const HAS_WORD = /[a-z0-9\u00c0-\u1fff\u3040-\ud7ff]/;

/** `null`: not a valid value. `undefined`: still being typed. */
type Parsed<T> = T | null | undefined;

function localDay(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/** Accepts 2026-12-20, 20/12/2026, 20/12, 2026-12 and 2026. Returns the first moment of the period, or the one after it. */
function parseDateValue(value: string, edge: 'start' | 'end', now: number): Parsed<number> {
  if (/^\d{0,3}$/.test(value)) return undefined;
  let start: Date | null = null;
  let unit: 'day' | 'month' | 'year' = 'day';
  let m: RegExpExecArray | null;
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value))) start = localDay(+m[1], +m[2], +m[3]);
  else if ((m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(value))) start = localDay(+m[3], +m[2], +m[1]);
  else if ((m = /^(\d{1,2})\/(\d{1,2})$/.exec(value))) {
    const year = new Date(now).getFullYear();
    start = localDay(year, +m[2], +m[1]);
    if (start && start.getTime() > now) start = localDay(year - 1, +m[2], +m[1]);
  } else if ((m = /^(\d{4})-(\d{1,2})$/.exec(value))) {
    start = localDay(+m[1], +m[2], 1);
    unit = 'month';
  } else if ((m = /^(\d{4})$/.exec(value))) {
    start = localDay(+m[1], 1, 1);
    unit = 'year';
  }
  if (!start) return null;
  if (edge === 'end') {
    if (unit === 'day') start.setDate(start.getDate() + 1);
    else if (unit === 'month') start.setMonth(start.getMonth() + 1);
    else start.setFullYear(start.getFullYear() + 1);
  }
  return start.getTime();
}

function parseOperator(field: Exclude<Field, 'text'>, rawValue: string, now: number): Parsed<Match> {
  const value = normalizeVietnamese(rawValue);
  if (!value) return undefined;
  switch (field) {
    case 'after':
    case 'before': {
      const moment = parseDateValue(value, field === 'after' ? 'start' : 'end', now);
      return typeof moment === 'number' ? { field, value: moment } : moment;
    }
    case 'is': {
      const status = STATUS_WORDS[value.replace(/[-_]/g, ' ')];
      return status ? { field, value: status } : null;
    }
    case 'points':
    case 'time': {
      const m = /^(<=|>=|<|>|=)?(\d*)$/.exec(value);
      if (!m) return null;
      return m[2] ? { field, op: (m[1] as CompareOp | undefined) ?? '=', value: Number(m[2]) } : undefined;
    }
    default:
      return { field, value };
  }
}

/** Reads the quoted or bare value at `start`; returns it with the position after it. */
function readValue(raw: string, start: number): { value: string; end: number; quoted: boolean } {
  if (start < raw.length && QUOTES.test(raw[start])) {
    let end = start + 1;
    while (end < raw.length && !QUOTES.test(raw[end])) end++;
    return { value: raw.slice(start + 1, end), end: end + 1, quoted: true };
  }
  let end = start;
  while (end < raw.length && !/\s/.test(raw[end])) end++;
  return { value: raw.slice(start, end), end, quoted: false };
}

/** Finds "operator:" at `start`. Two-word names ("tác giả:") are tried together with one-word names. */
function readOperator(raw: string, start: number): { field: Exclude<Field, 'text'>; end: number } | null {
  const m = /^[^\s:]+(?: [^\s:]+)?(?=:)/.exec(raw.slice(start, start + 24));
  if (!m) return null;
  const name = normalizeVietnamese(m[0]);
  if (!Object.prototype.hasOwnProperty.call(OPERATORS, name)) return null;
  let end = start + m[0].length + 1;
  // "từ: 20/12" is how Vietnamese is usually typed. In "nguồn: tag:ai" the first operator is still empty.
  if (raw[end] === ' ' && !readOperator(raw, end + 1)) end++;
  return { field: OPERATORS[name], end };
}

/** Turns what the reader typed into clauses. Anything it does not understand is plain text; it never throws. */
export function parseQuery(input: string, now: number = Date.now()): Clause[] {
  const raw = input.normalize('NFC');
  const clauses: Clause[] = [];
  let joinNext = false;
  let position = 0;

  while (position < raw.length) {
    if (/\s/.test(raw[position])) {
      position++;
      continue;
    }
    const negated = raw[position] === '-' && position + 1 < raw.length && !/\s/.test(raw[position + 1]);
    const start = negated ? position + 1 : position;

    let match: Parsed<Match>;
    const operator = readOperator(raw, start);
    if (operator) {
      const { value, end } = readValue(raw, operator.end);
      match = parseOperator(operator.field, value, now);
      if (match !== null) position = end;
    }
    if (!operator || match === null) {
      const { value, end, quoted } = readValue(raw, start);
      position = end;
      if (!quoted && !negated && /^(OR|HOẶC|\|)$/.test(value)) {
        joinNext = clauses.length > 0;
        continue;
      }
      const text = normalizeVietnamese(quoted ? value : value.replace(/^[(,;]+|[),;!?:.]+$/g, '')).replace(/\s+/g, ' ');
      match = HAS_WORD.test(text) ? { field: 'text', value: text, phrase: quoted } : undefined;
    }
    if (!match) continue;

    const term: Term = { negated, match };
    if (joinNext) clauses[clauses.length - 1].push(term);
    else clauses.push([term]);
    joinNext = false;
  }
  return mergeSingleValueFields(clauses);
}

/** A story has one source and one category, so "source:a source:b" can only mean either of them. */
function mergeSingleValueFields(clauses: Clause[]): Clause[] {
  const result: Clause[] = [];
  const firstOf = new Map<Field, Clause>();
  for (const clause of clauses) {
    const field = clause[0].match.field;
    const isMergeable = (field === 'source' || field === 'cat') && clause.every((t) => !t.negated && t.match.field === field);
    const first = isMergeable ? firstOf.get(field) : undefined;
    if (first) {
      first.push(...clause);
      continue;
    }
    if (isMergeable) firstOf.set(field, clause);
    result.push(clause);
  }
  return result;
}

/** Two letters start too many words: tag:ai must not find AirPods, so short tags match whole words only. */
export const isShortTag = (value: string) => value.length <= 2;

/** Words, phrases and tags a matching story contains, for highlighting. */
export function queryWords(query: string): Array<{ value: string; wholeOnly: boolean }> {
  return parseQuery(query)
    .flat()
    .flatMap(({ negated, match }) => {
      if (negated) return [];
      if (match.field === 'text') return [{ value: match.value, wholeOnly: match.phrase }];
      return match.field === 'tag' ? [{ value: match.value, wholeOnly: isShortTag(match.value) }] : [];
    });
}
