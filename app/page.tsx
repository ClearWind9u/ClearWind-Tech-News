import { getNewsDatabase } from '@/lib/db';
import { NewsAppClient } from '@/components/NewsAppClient';
import { articleUrl } from '@/lib/site';
import { mergeFeeds, selectInitialArticles, toClientArticle } from '@/lib/feed';
import { pickDailyBriefing } from '@/lib/briefing';
import { countRecent, pickDiscussed, pickTopOfWeek, TICKER_SIZE, TOP_WEEK_SIZE } from '@/lib/home_feed';
import { computeMultiSourceConvergence } from '@/lib/trend_clustering';
import { toJsonLd } from '@/lib/json_ld';

export const revalidate = 60; // ISR: Revalidate every 60 seconds

export default async function HomePage() {
  const newsData = await getNewsDatabase();
  const renderedAt = Date.now();
  const briefingIds = pickDailyBriefing(newsData.articles).map((a) => a.id);
  // Ticker and ranking are complete on first paint, so nothing jumps when the full feed arrives.
  const frontPageExtras = [
    ...pickDiscussed(newsData.articles, TICKER_SIZE, renderedAt),
    ...pickTopOfWeek(newsData.articles, computeMultiSourceConvergence(newsData.articles), new Set(briefingIds), TOP_WEEK_SIZE, renderedAt),
  ];

  // Generate ItemList JSON-LD for rich snippet indexing of the top 20 latest articles
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Top Tin Tức Công Nghệ & IT Tinh Gọn',
    description: 'Danh sách các bài báo công nghệ, lập trình và AI nổi bật nhất hôm nay.',
    itemListElement: (newsData.articles || []).slice(0, 20).map((art, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'NewsArticle',
        headline: art.title_vi || art.title_en,
        description: art.summary_vi[0],
        url: articleUrl(art.id),
        sameAs: art.url,
        datePublished: art.publishedAt,
        inLanguage: 'vi',
        author: {
          '@type': 'Person',
          name: art.authorName || art.sourceName || 'ClearWind',
        },
        publisher: {
          '@type': 'Organization',
          name: art.sourceName,
        },
        image: art.thumbnailUrl ? [art.thumbnailUrl] : undefined,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(itemListJsonLd) }}
      />
      <NewsAppClient
        initialArticles={mergeFeeds(selectInitialArticles(newsData.articles), frontPageExtras.map(toClientArticle))}
        briefingIds={briefingIds}
        initialRecentCount={countRecent(newsData.articles, 24, renderedAt)}
        renderedAt={renderedAt}
      />
    </>
  );
}
