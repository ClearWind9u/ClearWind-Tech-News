/** Which calendar day and wall time a story belongs to, for the reader. */
export interface Clock {
  now: number;
  /** Minutes east of UTC at that moment. */
  offsetAt: (time: number) => number;
}

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

/** The server does not know the reader's time zone; most readers are in Vietnam, so few pages change after hydration. */
export const vietnamClock = (now: number): Clock => ({ now, offsetAt: () => 7 * 60 });

export const readerClock = (): Clock => ({ now: Date.now(), offsetAt: (time) => -new Date(time).getTimezoneOffset() });

/** Local wall time as `YYYY-MM-DDTHH:mm…`, built by hand because Intl output differs between Node and browsers. */
function toLocalIso(time: number, clock: Clock): string {
  return Number.isNaN(time) ? '' : new Date(time + clock.offsetAt(time) * MINUTE_MS).toISOString();
}

/** YYYY-MM-DD; empty for an unreadable date. */
export const localDay = (time: number, clock: Clock) => toLocalIso(time, clock).slice(0, 10);

/** HH:mm; empty for an unreadable date. */
export const localTime = (publishedAt: string, clock: Clock) => toLocalIso(Date.parse(publishedAt), clock).slice(11, 16);

/** D/M in both languages, next to the time; empty for an unreadable date. */
export function shortDate(publishedAt: string, clock: Clock): string {
  const [, month, day] = localDay(Date.parse(publishedAt), clock).split('-').map(Number);
  return day ? `${day}/${month}` : '';
}

/** "08:30" today, "17:05 25/12" on any other day. */
export function storyTime(publishedAt: string, clock: Clock): string {
  const isToday = localDay(Date.parse(publishedAt), clock) === localDay(clock.now, clock);
  return isToday ? localTime(publishedAt, clock) : `${localTime(publishedAt, clock)} ${shortDate(publishedAt, clock)}`.trim();
}

/** Consecutive stories of one day; expects the stories in time order. */
export function groupByDay<T extends { publishedAt: string }>(stories: readonly T[], clock: Clock): Array<{ day: string; stories: T[] }> {
  const groups: Array<{ day: string; stories: T[] }> = [];
  for (const story of stories) {
    const day = localDay(Date.parse(story.publishedAt), clock);
    const last = groups[groups.length - 1];
    if (last?.day === day) last.stories.push(story);
    else groups.push({ day, stories: [story] });
  }
  return groups;
}

const WEEKDAYS = {
  vi: ['Chủ Nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "Hôm nay, thứ Bảy 26/12". Both days are YYYY-MM-DD. */
export function dayHeading(day: string, today: string, lang: 'vi' | 'en', labels: { today: string; yesterday: string }): string {
  if (!day) return '';
  const date = new Date(`${day}T00:00:00Z`);
  const [year, month, dayOfMonth] = day.split('-').map(Number);
  const isOtherYear = !today.startsWith(day.slice(0, 4));
  const weekday = WEEKDAYS[lang][date.getUTCDay()];
  const text = lang === 'vi'
    ? `${weekday} ${dayOfMonth}/${month}${isOtherYear ? `/${year}` : ''}`
    : `${weekday}, ${MONTHS_EN[month - 1]} ${dayOfMonth}${isOtherYear ? `, ${year}` : ''}`;

  const daysAgo = (Date.parse(`${today}T00:00:00Z`) - date.getTime()) / DAY_MS;
  if (daysAgo === 0) return `${labels.today}, ${text}`;
  if (daysAgo === 1) return `${labels.yesterday}, ${text}`;
  return text[0].toUpperCase() + text.slice(1);
}
