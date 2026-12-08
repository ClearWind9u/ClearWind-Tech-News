import { MetadataRoute } from 'next';
import { CANONICAL_CATEGORIES } from '@/types/news';
import { getNewsDatabase } from '@/lib/db';
import { SITE_URL, articleUrl } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { lastUpdated, articles } = await getNewsDatabase();
  const siteModified = new Date(lastUpdated);

  const home: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: siteModified, changeFrequency: 'hourly', priority: 1.0 },
  ];

  const categories: MetadataRoute.Sitemap = CANONICAL_CATEGORIES.map((category) => ({
    url: `${SITE_URL}/?category=${encodeURIComponent(category)}`,
    lastModified: siteModified,
    changeFrequency: 'daily',
    priority: 0.6,
  }));

  const articlePages: MetadataRoute.Sitemap = articles.map((article) => ({
    url: articleUrl(article.id),
    lastModified: new Date(article.publishedAt),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  return [...home, ...categories, ...articlePages];
}
