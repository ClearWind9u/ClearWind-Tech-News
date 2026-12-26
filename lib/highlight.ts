import { queryWords } from './search_query';
import { indexOfWord, normalizeVietnamese } from './search_utils';

export type TextRange = [start: number, end: number];

/** Results are highlighted again on every keystroke; the alphabet is small, so each letter is normalized once. */
const letterCache = new Map<string, string>();

function normalizeLetter(letter: string): string {
  let normalized = letterCache.get(letter);
  if (normalized === undefined) {
    normalized = /\s/.test(letter) ? ' ' : normalizeVietnamese(letter);
    letterCache.set(letter, normalized);
  }
  return normalized;
}

/** Parts of `text` that the query matches, as non-overlapping ranges in reading order. */
export function highlightRanges(text: string, query: string): TextRange[] {
  const words = queryWords(query);
  if (words.length === 0) return [];

  // Normalize letter by letter and remember where each one came from: removing accents changes positions.
  let normalized = '';
  const origin: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const letters = normalizeLetter(text[i]);
    for (let k = 0; k < letters.length; k++) origin.push(i);
    normalized += letters;
  }

  const ranges: TextRange[] = [];
  for (const { value, wholeOnly } of words) {
    for (let hit = indexOfWord(normalized, value); hit; hit = indexOfWord(normalized, value, hit.index + 1)) {
      if (wholeOnly && !hit.isWhole) continue;
      const next = hit.index + value.length;
      ranges.push([origin[hit.index], next < origin.length ? origin[next] : text.length]);
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);

  const merged: TextRange[] = [];
  for (const [start, end] of ranges) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}
