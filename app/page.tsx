import { getNewsDatabase } from '@/lib/db';
import { NewsAppClient } from '@/components/NewsAppClient';
import { articleUrl } from '@/lib/site';
import { selectInitialArticles } from '@/lib/feed';
import { pickTopStories } from '@/lib/briefing';
import { DEFAULT_FILTERS } from '@/lib/filters';
import { filterArticles } from '@/lib/search_engine';
import { convergenceFromGroups, findStoryGroups } from '@/lib/trend_clustering';
import { toJsonLd } from '@/lib/json_ld';

export const revalidate = 60; // ISR: Revalidate every 60 seconds

/** Enough to count the new stories up to "99+" before the full feed is loaded. */
const RECENT_COUNT = 100;

export default async function HomePage() {
  const { articles } = await getNewsDatabase();
  const renderedAt = Date.now();
  const storyGroups = findStoryGroups(articles);
  const topStories = pickTopStories(articles, convergenceFromGroups(articles, storyGroups), renderedAt);
  const topStoryIds = topStories.map((a) => a.id);
  // Same rules as the feed in the browser, so the number of pages does not change when everything is loaded.
  const plainFeed = filterArticles(articles, DEFAULT_FILTERS, { isRead: () => false, isSaved: () => false, now: renderedAt });

  // Generate ItemList JSON-LD for rich snippet indexing of the top 20 latest articles
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Top Tin Tức Công Nghệ & IT Tinh Gọn',
    description: 'Danh sách các bài báo công nghệ, lập trình và AI nổi bật nhất hôm nay.',
    itemListElement: articles.slice(0, 20).map((art, index) => ({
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
        initialArticles={selectInitialArticles(articles, topStories, storyGroups)}
        topStoryIds={topStoryIds}
        storyGroups={storyGroups}
        plainFeedCount={plainFeed.filter((a) => !topStoryIds.includes(a.id)).length}
        recentStories={plainFeed.slice(0, RECENT_COUNT).map(({ publishedAt, sourceName }) => ({ publishedAt, sourceName }))}
        renderedAt={renderedAt}
      />
    </>
  );
}
