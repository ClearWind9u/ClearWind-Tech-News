/**
 * Normalizes Vietnamese text: lowercase, no diacritics, straight apostrophes
 * E.g. "Trí tuệ nhân tạo" -> "tri tue nhan tao"
 */
export function normalizeVietnamese(str: string): string {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[‘’]/g, "'")
    .trim();
}

const isWordChar = (char: string | undefined) => char !== undefined && /[a-z0-9]/.test(char);

/**
 * First place at or after `from` where `value` starts a word in normalized text ("rust" is in
 * "rust 1.90", not in "trust"). `isWhole` is false when the word goes on ("open" in "openai").
 */
export function indexOfWord(text: string, value: string, from = 0): { index: number; isWhole: boolean } | null {
  if (!value) return null;
  const needsStart = isWordChar(value[0]);
  const needsEnd = isWordChar(value[value.length - 1]);
  for (let index = text.indexOf(value, from); index !== -1; index = text.indexOf(value, index + 1)) {
    if (needsStart && isWordChar(text[index - 1])) continue;
    return { index, isWhole: !needsEnd || !isWordChar(text[index + value.length]) };
  }
  return null;
}

/** True when any field contains the query at the start of a word, ignoring case and diacritics. */
export function matchSearchQuery(
  query: string,
  ...targets: (string | string[] | undefined | null)[]
): boolean {
  const normalizedQuery = normalizeVietnamese(query ?? '');
  if (!normalizedQuery) return true;
  return targets.flat().some((value) => value && indexOfWord(normalizeVietnamese(value), normalizedQuery) !== null);
}
