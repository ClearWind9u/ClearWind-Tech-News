import { notFound } from 'next/navigation';
import { ArticleView } from '@/components/ArticleView';
import { getNewsDatabase } from '@/lib/db';
import { toClientArticle } from '@/lib/feed';
import { pickRelated } from '@/lib/related_stories';
import { getCategoryLabel, type NewsItem } from '@/types/news';
import { Metadata } from 'next';
import { followableTopics, topicKey } from '@/lib/topics';
import { SITE_URL, articleUrl } from '@/lib/site';
import { toJsonLd } from '@/lib/json_ld';

export const revalidate = 3600;

/** Built ahead of time; every other story is rendered on its first visit and then cached. */
const PRERENDERED_COUNT = 50;
const RELATED_COUNT = 5;

const newestFirst = (articles: readonly NewsItem[]) => [...articles].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

// ─── Static Params ─────────────────────────────────────────────────────────────
export async function generateStaticParams() {
  try {
    const db = await getNewsDatabase();
    return newestFirst(db.articles).slice(0, PRERENDERED_COUNT).map((a) => ({ id: a.id }));
  } catch {
    return [];
  }
}

// ─── Dynamic Metadata ──────────────────────────────────────────────────────────
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const db = await getNewsDatabase();
    const article = db.articles.find((a) => a.id === id);
    if (!article) return { title: 'Bài viết không tồn tại | ClearWind' };

    const title = article.title_vi || article.title_en;
    const description = article.summary_vi?.[0] || article.summary_en?.[0] || '';

    return {
      title: `${title} | ClearWind Tech News`,
      description,
      openGraph: {
        type: 'article',
        title,
        description,
        url: articleUrl(article.id),
        siteName: 'ClearWind Tech News',
        locale: 'vi_VN',
        publishedTime: article.publishedAt,
        authors: [article.authorName || article.sourceName || 'ClearWind'],
        tags: article.tags,
        images: article.thumbnailUrl
          ? [{ url: article.thumbnailUrl, width: 1200, height: 630, alt: title }]
          : [`/article/${article.id}/opengraph-image`],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: article.thumbnailUrl
          ? [article.thumbnailUrl]
          : [`/article/${article.id}/opengraph-image`],
      },
      alternates: {
        canonical: articleUrl(article.id),
      },
    };
  } catch {
    return { title: 'ClearWind Tech News' };
  }
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getNewsDatabase();
  const article = db.articles.find((a) => a.id === id);
  if (!article) notFound();

  const byDate = newestFirst(db.articles);
  const position = byDate.findIndex((a) => a.id === article.id);
  const newer = byDate[position - 1];
  const older = byDate[position + 1];

  // Neighbours already have their own links on the page.
  const related = pickRelated(article, byDate.filter((a) => a !== newer && a !== older), RELATED_COUNT);

  const followableKeys = followableTopics(db.articles.map((a) => a.tags)).map(topicKey);

  const catVi = getCategoryLabel(article.category, 'vi');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title_vi || article.title_en,
    alternativeHeadline: article.title_en,
    description: article.summary_vi?.[0] ?? '',
    url: articleUrl(article.id),
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    inLanguage: ['vi-VN', 'en-US'],
    author: { '@type': 'Person', name: article.authorName || article.sourceName },
    publisher: {
      '@type': 'Organization',
      name: 'ClearWind Tech News',
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon.svg` },
    },
    ...(article.thumbnailUrl ? { image: { '@type': 'ImageObject', url: article.thumbnailUrl } } : {}),
    keywords: article.tags.join(', '),
    articleSection: article.category,
    isAccessibleForFree: true,
    sameAs: [article.url],
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: catVi, item: `${SITE_URL}/?category=${encodeURIComponent(article.category)}` },
        { '@type': 'ListItem', position: 3, name: article.title_vi || article.title_en },
      ],
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(jsonLd) }} />
      <ArticleView
        article={toClientArticle(article)}
        related={related.map(toClientArticle)}
        newer={newer && toClientArticle(newer)}
        older={older && toClientArticle(older)}
        followable={article.tags.filter((tag) => followableKeys.includes(topicKey(tag)))}
      />
    </>
  );
}
