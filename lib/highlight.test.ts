import { expect, test } from 'vitest';
import { highlightRanges } from './highlight';

const marked = (text: string, query: string) => highlightRanges(text, query).map(([start, end]) => text.slice(start, end));

test('marks words regardless of case and diacritics, at word starts only', () => {
  expect(marked('Trí tuệ nhân tạo và Rust, không phải trust', 'tri RUST')).toEqual(['Trí', 'Rust']);
  expect(marked('OpenAI mở ChatGPT', 'open')).toEqual(['Open']);
});
test('works on decomposed text (letters followed by combining marks)', () => {
  expect(marked('Điện thoại'.normalize('NFD'), 'dien thoai').join(' ')).toBe('Điện thoại'.normalize('NFD'));
});
test('phrases are whole, exclusions and field operators are not marked', () => {
  expect(marked('A zero day in zero trust', '"zero day" -trust source:zero')).toEqual(['zero day']);
  expect(marked('AI in AirPods', 'tag:ai')).toEqual(['AI']);
});
test('overlapping matches are merged', () => {
  expect(marked('zero day flaw', '"zero day" day')).toEqual(['zero day']);
});
test('no query, no marks', () => expect(highlightRanges('anything', '')).toEqual([]));
