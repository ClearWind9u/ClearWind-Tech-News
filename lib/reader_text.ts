/** A number that carries a unit, currency or percent sign. Bare numbers (years, versions, CVE ids) stay plain. */
const FIGURE =
  /(^|[\s("“])((?:[$€£]\s?\d[\d.,]*\d|[$€£]\s?\d|\d[\d.,]*\d|\d)(?:\s?(?:%|(?:triệu|tỷ|tỉ|nghìn|million|billion|trillion)(?:\s(?:USD|đồng|NDT|euros?|dollars|yuan))?|USD|NDT|đồng|[KMGTP]B|mAh)(?![\wÀ-ỹ])))|(^|[\s("“])([$€£]\s?\d(?:[\d.,]*\d)?[KMBT]?)(?![\wÀ-ỹ])/g;

export interface TextPart {
  text: string;
  isFigure: boolean;
}

/** Splits a takeaway so its key figures can be emphasized. Joining the parts always gives the input back. */
export function splitFigures(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let end = 0;
  for (const match of Array.from(text.matchAll(FIGURE))) {
    const figure = match[2] ?? match[4];
    const start = match.index + match[0].length - figure.length;
    if (start > end) parts.push({ text: text.slice(end, start), isFigure: false });
    parts.push({ text: figure, isFigure: true });
    end = start + figure.length;
  }
  if (end < text.length) parts.push({ text: text.slice(end), isFigure: false });
  return parts;
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const VIETNAM_OFFSET_MS = 7 * 3_600_000;

/**
 * Publish time in Vietnam time. Built by hand because Intl output differs between Node and browsers
 * (and between time zones), which would break hydration of the statically rendered article page.
 */
export function formatPublishedAt(publishedAt: string, lang: 'vi' | 'en'): string {
  const time = new Date(publishedAt).getTime();
  if (Number.isNaN(time)) return '';
  const local = new Date(time + VIETNAM_OFFSET_MS);
  const pad = (value: number) => String(value).padStart(2, '0');
  const clock = `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`;
  return lang === 'vi'
    ? `${pad(local.getUTCDate())}/${pad(local.getUTCMonth() + 1)}/${local.getUTCFullYear()}, ${clock}`
    : `${MONTHS_EN[local.getUTCMonth()]} ${local.getUTCDate()}, ${local.getUTCFullYear()}, ${clock} GMT+7`;
}
