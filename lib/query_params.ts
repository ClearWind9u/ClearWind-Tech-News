/** Parses a positive integer query param; invalid or missing → fallback, too large → max. */
export function parsePositiveInt(value: string | null, fallback: number, max: number): number {
  if (value === null || !/^\d+(\.\d+)?$/.test(value.trim())) return fallback;
  const parsed = Math.floor(Number(value));
  if (parsed < 1) return fallback;
  return Math.min(parsed, max);
}
