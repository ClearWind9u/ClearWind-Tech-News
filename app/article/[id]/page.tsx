import { notFound } from 'next/navigation';
import { ArticleView } from '@/components/ArticleView';
import { getNewsDatabase } from '@/lib/db';
import { toClientArticle } from '@/lib/feed';
import { getCategoryLabel } from '@/types/news';
import { Metadata } from 'next';
import { SITE_URL, articleUrl } from '@/lib/site';
import { toJsonLd } from '@/lib/json_ld';

export const revalidate = 3600;

// ─── Static Params ─────────────────────────────────────────────────────────────
export async function generateStaticParams() {
  try {
    const db = await getNewsDatabase();
    return (db.articles ?? []).map((a) => ({ id: a.id }));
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

  const byDate = [...db.articles].sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  const position = byDate.findIndex((a) => a.id === article.id);
  const newer = byDate[position - 1];
  const older = byDate[position + 1];

  // Neighbours already have their own links on the page.
  const related = byDate
    .filter((a) => a.category === article.category && ![article.id, newer?.id, older?.id].includes(a.id))
    .sort((a, b) => b.hotScore - a.hotScore)
    .slice(0, 3);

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
      />
    </>
  );
}
