import { describe, expect, test } from 'vitest';
import { parseQuery, queryWords, type Clause } from './search_query';

const NOW = new Date(2026, 11, 25, 9).getTime();
const parse = (raw: string) => parseQuery(raw, NOW);
/** Compact form: "field=value", negation as "!", alternatives joined with "|". */
const show = (clauses: Clause[]) =>
  clauses.map((clause) =>
    clause
      .map(({ negated, match: m }) => {
        const body =
          m.field === 'text' ? (m.phrase ? `"${m.value}"` : m.value)
          : m.field === 'points' || m.field === 'time' ? `${m.field}${m.op}${m.value}`
          : m.field === 'after' || m.field === 'before' ? `${m.field}=${new Date(m.value).toLocaleString('sv-SE').slice(0, 16)}`
          : `${m.field}=${m.value}`;
        return (negated ? '!' : '') + body;
      })
      .join('|')
  );

describe('parseQuery: words, phrases, exclusion, OR', () => {
  test('words are separate AND clauses, normalized', () => {
    expect(show(parse('Trí tuệ  OpenAI,'))).toEqual(['tri', 'tue', 'openai']);
  });
  test('quotes make a phrase, also curly ones', () => {
    expect(show(parse('"Trí tuệ nhân tạo" “zero day”'))).toEqual(['"tri tue nhan tao"', '"zero day"']);
  });
  test('a leading minus excludes, a minus inside a word does not', () => {
    expect(show(parse('gpt-6 -apple -"vision pro" -tag:ios'))).toEqual(['gpt-6', '!apple', '!"vision pro"', '!tag=ios']);
  });
  test('OR joins its neighbours, HOẶC and | too; lowercase or is a word', () => {
    expect(show(parse('rust OR go source:genk'))).toEqual(['rust|go', 'source=genk']);
    expect(show(parse('rust HOẶC go | zig'))).toEqual(['rust|go|zig']);
    expect(show(parse('this or that'))).toEqual(['this', 'or', 'that']);
  });
  test('keeps symbols that belong to a name', () => {
    expect(show(parse('c++ c# next.js .net'))).toEqual(['c++', 'c#', 'next.js', '.net']);
  });
});

describe('parseQuery: operators in English and Vietnamese', () => {
  test.each([
    ['source:genk', 'source=genk'],
    ['nguồn:genk', 'source=genk'],
    ['nguon:"Tuổi Trẻ"', 'source=tuoi tre'],
    ['source: "Hacker News"', 'source=hacker news'],
    ['tag:OpenAI', 'tag=openai'],
    ['thẻ:OpenAI', 'tag=openai'],
    ['cat:cyber', 'cat=cyber'],
    ['mục:"an ninh mạng"', 'cat=an ninh mang'],
    ['author:Jess', 'author=jess'],
    ['tác giả:Jess', 'author=jess'],
    ['is:unread', 'is=unread'],
    ['là:"chưa đọc"', 'is=unread'],
    ['is:read', 'is=read'],
    ['là:đã-đọc', 'is=read'],
    ['is:saved', 'is=saved'],
    ['là:đã-lưu', 'is=saved'],
    ['points:>100', 'points>100'],
    ['điểm:>=100', 'points>=100'],
    ['time:<5', 'time<5'],
    ['phút:5', 'time=5'],
  ])('%s', (raw, expected) => expect(show(parse(raw))).toEqual([expected]));

  test('dates are local days: after starts that day, before ends it', () => {
    const [start, end] = ['after=2026-12-20 00:00', 'before=2026-12-21 00:00'];
    for (const raw of ['after:2026-12-20', 'từ:20/12/2026', 'tu:20/12', 'từ: 20-12-2026']) expect(show(parse(raw))).toEqual([start]);
    for (const raw of ['before:2026-12-20', 'đến:20/12/2026', 'den:20/12']) expect(show(parse(raw))).toEqual([end]);
  });
  test('a day without a year is the most recent one', () => {
    expect(show(parseQuery('từ:30/12', NOW))).toEqual(['after=2025-12-30 00:00']);
  });
  test('month and year ranges', () => {
    expect(show(parse('after:2026-12 before:2026-12'))).toEqual(['after=2026-12-01 00:00', 'before=2027-01-01 00:00']);
    expect(show(parse('before:2025'))).toEqual(['before=2026-01-01 00:00']);
  });
  test('several sources or categories widen, because a story has only one', () => {
    expect(show(parse('source:genk ai source:zing'))).toEqual(['source=genk|source=zing', 'ai']);
    expect(show(parse('-source:genk -source:zing'))).toEqual(['!source=genk', '!source=zing']);
  });
});

describe('parseQuery: malformed input', () => {
  test('unknown operators and bad values are plain text', () => {
    expect(show(parse('foo:bar'))).toEqual(['foo:bar']);
    expect(show(parse('https://x.dev/a'))).toEqual(['https://x.dev/a']);
    expect(show(parse('after:2026-13-45'))).toEqual(['after:2026-13-45']);
    expect(show(parse('from:31/02/2026'))).toEqual(['from:31/02/2026']);
    expect(show(parse('is:happy points:many'))).toEqual(['is:happy', 'points:many']);
  });
  test('an operator still being typed does not narrow anything', () => {
    for (const raw of ['source:', 'nguồn: ', 'tag:"', 'points:>', 'after:', 'after:20', 'time:<', '-', '-source:', '"', 'OR', '| |', '-"']) {
      expect(show(parse(raw)), raw).toEqual([]);
    }
  });
  test('a pasted title keeps working', () => {
    expect(show(parse('OpenAI – what’s next — (part 2)'))).toEqual(['openai', "what's", 'next', 'part', '2']);
  });
  test('an empty operator does not swallow the next one', () => {
    expect(show(parse('nguồn: is:unread'))).toEqual(['is=unread']);
    expect(show(parse('source: tag: tag:ai'))).toEqual(['tag=ai']);
  });
  test('stray OR and unclosed quotes', () => {
    expect(show(parse('OR rust OR'))).toEqual(['rust']);
    expect(show(parse('"zero day'))).toEqual(['"zero day"']);
  });
  test('never throws', () => {
    const alphabet = ['"', '-', ':', 'OR', '|', ' ', 'source', 'từ', 'after:', 'points:>', '\\', '(', '[', '*', '💥', 'đ', '\n', '0', '/'];
    let seed = 7;
    for (let i = 0; i < 3000; i++) {
      let raw = '';
      for (let k = 0; k < 9; k++) raw += alphabet[(seed = (seed * 48271) % 2147483647) % alphabet.length];
      expect(() => parse(raw), raw).not.toThrow();
    }
  });
});

test('queryWords lists what a match should highlight', () => {
  expect(queryWords('rust OR "zero day" -apple tag:openai source:genk').map((w) => w.value)).toEqual(['rust', 'zero day', 'openai']);
});
