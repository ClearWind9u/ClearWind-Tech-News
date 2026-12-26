import type { NewsItem } from '../types/news';
import { isTopicTag } from './topics';

const topicsOf = (article: NewsItem) => new Set(article.tags.filter(isTopicTag).map((tag) => tag.trim().toLowerCase()));

/** Stories of the same category or with a shared topic: most shared topics first, then the newest. */
export function pickRelated(current: NewsItem, articles: readonly NewsItem[], limit: number): NewsItem[] {
  const topics = topicsOf(current);
  return articles
    .filter((article) => article.id !== current.id)
    .map((article) => ({ article, shared: Array.from(topicsOf(article)).filter((topic) => topics.has(topic)).length }))
    .filter(({ article, shared }) => shared > 0 || article.category === current.category)
    .sort((a, b) => b.shared - a.shared || Date.parse(b.article.publishedAt) - Date.parse(a.article.publishedAt))
    .slice(0, limit)
    .map(({ article }) => article);
}
