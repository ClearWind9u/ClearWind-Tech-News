import { expect, test } from 'vitest';
import { buildSpeechScript } from './speech_script';

test('reads the headline, every point in order, then the ending', () => {
  const script = buildSpeechScript({ title: 'Redis 9', points: ['Một.', 'Hai.', 'Ba.'], sourceName: 'GenK' }, 'vi');
  expect(script.map((part) => part.pointIndex)).toEqual([-1, 0, 1, 2, null]);
  expect(script[0].text).toContain('GenK');
  expect(script[1].text).toBe('Điểm thứ nhất, Một.');
});

test('spells acronyms in the language of the voice', () => {
  const first = (lang: 'vi' | 'en') => buildSpeechScript({ title: 'x', points: ['API & 5%'], sourceName: 'y' }, lang)[1].text;
  expect(first('vi')).toBe('Điểm thứ nhất, ây pi ai và 5 phần trăm');
  expect(first('en')).toBe('Key point 1: A-P-I and 5 percent');
});

test('no part is longer than the speech service accepts, and no word is lost', () => {
  const words = Array.from({ length: 90 }, (_, i) => `word${i}`);
  const parts = buildSpeechScript({ title: 'x', points: [words.join(' ')], sourceName: 'y' }, 'en').filter((p) => p.pointIndex === 0);
  expect(Math.max(...parts.map((p) => p.text.length))).toBeLessThanOrEqual(200);
  expect(parts.map((p) => p.text).join(' ')).toBe(`Key point 1: ${words.join(' ')}`);
});
