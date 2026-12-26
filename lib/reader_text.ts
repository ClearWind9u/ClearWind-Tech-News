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
