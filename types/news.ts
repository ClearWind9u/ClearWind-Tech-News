import { z } from 'zod';


export const CANONICAL_CATEGORIES = [
  'AI & Machine Learning',
  'Software Engineering',
  'Cybersecurity',
  'DevOps & Cloud',
  'Mobile & Web',
  'Tech Trends & Startups',
] as const;

export type CanonicalCategory = (typeof CANONICAL_CATEGORIES)[number];

const CATEGORY_LABELS: Record<string, { vi: string; en: string }> = {
  'AI & Machine Learning': { vi: 'Trí tuệ nhân tạo', en: 'AI & Machine Learning' },
  'Software Engineering': { vi: 'Kỹ thuật phần mềm', en: 'Software Engineering' },
  'Cybersecurity': { vi: 'An ninh mạng', en: 'Cybersecurity' },
  'DevOps & Cloud': { vi: 'Điện toán đám mây', en: 'DevOps & Cloud' },
  'Mobile & Web': { vi: 'Lập trình Web & Mobile', en: 'Mobile & Web' },
  'Tech Trends & Startups': { vi: 'Xu hướng công nghệ', en: 'Tech Trends & Startups' },
};

export function getCategoryLabel(category: string, lang: 'vi' | 'en'): string {
  if (CATEGORY_LABELS[category]) {
    return CATEGORY_LABELS[category][lang];
  }
  return category;
}

/** Only web links may reach href/src: blocks javascript:, data: and other schemes. */
const isWebUrl = (value: string) => /^https?:\/\//i.test(value);
const WebUrl = z.string().url().refine(isWebUrl, 'must be an http(s) URL');
/** An unusable image link drops the image, not the whole article. */
const OptionalWebUrl = WebUrl.optional().catch(undefined);

export const NewsItemSchema = z.object({
  id: z.string(),
  title_vi: z.string(),
  title_en: z.string(),
  summary_vi: z.array(z.string()).min(1),
  summary_en: z.array(z.string()).min(1),
  originalTitle: z.string(),
  url: WebUrl,
  sourceName: z.string(),
  sourceOrigin: z.enum(['vietnam', 'global']),
  category: z.string(),
  tags: z.array(z.string()),
  hotScore: z.number().min(1).max(100),
  readTimeMinutes: z.number().min(1).max(30),
  publishedAt: z.string(),
  thumbnailUrl: OptionalWebUrl,
  contentSnippet: z.string().optional(),
  authorName: z.string().optional(),
  authorAvatar: OptionalWebUrl,
  upvotes: z.number().optional().default(0),
  commentsCount: z.number().optional().default(0),
});

export type NewsItem = z.infer<typeof NewsItemSchema>;

export const NewsDatabaseSchema = z.object({
  lastUpdated: z.string(),
  totalArticles: z.number(),
  articles: z.array(NewsItemSchema),
});

export type NewsDatabase = z.infer<typeof NewsDatabaseSchema>;

export type TimeFilterOption = 'all' | '24h' | '7d';

export const TIME_FILTER_OPTIONS: readonly TimeFilterOption[] = ['all', '24h', '7d'];

/** Time range shown on first visit and restored by "reset filters". */
export const DEFAULT_TIME_FILTER: TimeFilterOption = 'all';

/** "All" still hides stories older than this, so the feed stays about current news. */
const ALL_WINDOW_HOURS = 24 * 30;
const RANGE_HOURS: Record<TimeFilterOption, number> = { all: ALL_WINDOW_HOURS, '24h': 24, '7d': 24 * 7 };

export function isTimeFilterOption(value: string | null): value is TimeFilterOption {
  return value !== null && (TIME_FILTER_OPTIONS as readonly string[]).includes(value);
}

export function isArticleInTimeRange(publishedAt: string, filter: TimeFilterOption): boolean {
  const articleTime = new Date(publishedAt).getTime();
  if (isNaN(articleTime)) return true;
  return (Date.now() - articleTime) / 3_600_000 <= RANGE_HOURS[filter];
}

export function isArticleOlderThanDays(publishedAt: string, days = 30): boolean {
  const articleTime = new Date(publishedAt).getTime();
  if (isNaN(articleTime)) return false;
  const diffMs = Date.now() - articleTime;
  return diffMs > days * 24 * 60 * 60 * 1000;
}

export function formatRelativeTime(publishedAt: string, lang: 'vi' | 'en'): string {
  const now = Date.now();
  const date = new Date(publishedAt).getTime();
  if (isNaN(date)) return '';
  const diffMs = now - date;
  const diffSec = Math.max(0, Math.floor(diffMs / 1000));
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMin < 1) {
    return lang === 'vi' ? 'Vừa xong' : 'Just now';
  }
  if (diffMin < 60) {
    return lang === 'vi' ? `${diffMin} phút trước` : `${diffMin}m ago`;
  }
  if (diffHours < 24) {
    return lang === 'vi' ? `${diffHours} giờ trước` : `${diffHours}h ago`;
  }
  if (diffDays === 1) {
    return lang === 'vi' ? 'Hôm qua' : 'Yesterday';
  }
  if (diffDays < 7) {
    return lang === 'vi' ? `${diffDays} ngày trước` : `${diffDays}d ago`;
  }
  return new Date(publishedAt).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    day: 'numeric',
    month: 'numeric',
    year: diffDays > 365 ? 'numeric' : undefined,
  });
}
