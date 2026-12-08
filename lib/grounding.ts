/** Numbers up to this value are often structural ("3 điểm", "2 rủi ro") and are not checked. */
const SMALL_NUMBER_LIMIT = 3;

/** English number words that sources spell out and summaries write as digits. */
const NUMBER_WORDS: Record<string, number> = {
  four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  thirty: 30, forty: 40, fifty: 50, hundred: 100, thousand: 1000,
};

/** Digit runs with separators and leading zeros removed: "1,25" / "1.25" -> "125", "07" -> "7". */
function numberTokens(text: string): string[] {
  return (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => String(Number(n.replace(/[.,]/g, ''))));
}

function sourceNumbers(sourceText: string): Set<string> {
  const known = new Set(numberTokens(sourceText));
  for (const word of sourceText.toLowerCase().match(/[a-z]+/g) ?? []) {
    if (word in NUMBER_WORDS) known.add(String(NUMBER_WORDS[word]));
  }
  return known;
}

/** Date notations a translation introduces without adding facts: "tháng 9", "7/12", "7/12/2026". */
function stripDateNotation(text: string): string {
  return text
    .replace(/tháng\s+(?:1[0-2]|0?[1-9])(?!\d)/gi, 'tháng')
    .replace(/\b(?:3[01]|[12]\d|0?[1-9])\/(?:1[0-2]|0?[1-9])(?:\/(\d{4}))?\b/g, (_m, year?: string) => year ?? '');
}

/**
 * Returns numbers in the summary that never appear in the source text.
 * Catches the most damaging kind of hallucination in tech news: invented versions, prices and percentages.
 */
export function findUngroundedNumbers(points: readonly string[], sourceText: string): string[] {
  const known = sourceNumbers(sourceText);
  const missing = new Set<string>();
  for (const token of numberTokens(stripDateNotation(points.join(' ')))) {
    if (Number(token) <= SMALL_NUMBER_LIMIT) continue;
    if (!known.has(token)) missing.add(token);
  }
  return Array.from(missing);
}
