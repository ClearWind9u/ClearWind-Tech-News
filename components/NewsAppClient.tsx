'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { CANONICAL_CATEGORIES, getCategoryLabel, type NewsItem } from '@/types/news';
import { PAGE_SIZE } from '@/lib/feed';
import { readerClock, vietnamClock } from '@/lib/feed_days';
import { countActiveFilters, DEFAULT_FILTERS, type FeedFilters } from '@/lib/filters';
import { isPlainFeed, needsFullFeed, orderFeed } from '@/lib/home_feed';
import { filterArticles } from '@/lib/search_engine';
import { convergenceFromGroups } from '@/lib/trend_clustering';
import { useBilingual } from './BilingualContext';
import { ActiveFilters } from './ActiveFilters';
import { CategoryFilter } from './CategoryFilter';
import { FeedToolbar, useSortLabels } from './FeedToolbar';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { FeedList } from './home/FeedList';
import { Pagination } from './home/Pagination';
import { TopStories } from './home/TopStories';
import { container } from './home/styles';
import { useFeedShortcuts } from './home/useFeedShortcuts';
import { useFeedUrl } from './home/useFeedUrl';
import { useFullFeed } from './home/useFullFeed';

const BookmarkDrawer = dynamic(() => import('./BookmarkDrawer').then((m) => m.BookmarkDrawer), { ssr: false });
const SpotlightSearchModal = dynamic(() => import('./SpotlightSearchModal').then((m) => m.SpotlightSearchModal), { ssr: false });

interface NewsAppClientProps {
  /** Everything the plain front page shows; the rest arrives from /api/feed when it is needed. */
  initialArticles: NewsItem[];
  /** Lead first. Decided on the server so the page is identical before and after hydration. */
  topStoryIds: string[];
  /** Ids of stories that report the same event. Too slow to compute in the browser. */
  storyGroups: string[][];
  /** Stories in the plain feed, the top stories not counted. */
  plainFeedCount: number;
  /** Server clock (epoch ms). */
  renderedAt: number;
}

export const NewsAppClient: React.FC<NewsAppClientProps> = ({ initialArticles, topStoryIds, storyGroups, plainFeedCount, renderedAt }) => {
  const { lang, t, bookmarks, isRead, isBookmarked, toggleBookmark, backfillBookmarks } = useBilingual();
  const { filters, page, setFeed, urlListener } = useFeedUrl();
  const [openPanel, setOpenPanel] = useState<'saved' | 'search' | 'filters' | null>(null);
  const closePanel = useCallback(() => setOpenPanel(null), []);
  const openSearch = useCallback(() => setOpenPanel('search'), []);
  const feedRef = useRef<HTMLDivElement>(null);

  const [clock, setClock] = useState(() => vietnamClock(renderedAt));
  useEffect(() => {
    const update = () => setClock(readerClock());
    update();
    // A tab left open overnight must not keep calling yesterday "today".
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, [renderedAt]);

  const { articles, groups, status, retry } = useFullFeed(initialArticles, storyGroups, needsFullFeed(filters, page, openPanel !== null));
  const convergence = useMemo(() => convergenceFromGroups(articles, groups), [articles, groups]);

  // Give legacy id-only bookmarks a snapshot while their article is still loaded.
  useEffect(() => {
    backfillBookmarks(articles);
  }, [articles, bookmarks, backfillBookmarks]);

  const isPlain = isPlainFeed(filters);
  const isFrontPage = isPlain && page === 1;
  const topStories = useMemo(() => topStoryIds.flatMap((id) => articles.find((a) => a.id === id) ?? []), [topStoryIds, articles]);
  const feed = useMemo(() => {
    const found = filterArticles(articles, filters, { isRead, isSaved: isBookmarked, now: clock.now });
    // The front page shows the top stories above the feed, so they are left out of it on every page.
    return orderFeed(isPlain ? found.filter((a) => !topStoryIds.includes(a.id)) : found, filters.sort, convergence);
  }, [articles, filters, isRead, isBookmarked, clock, isPlain, topStoryIds, convergence]);

  const isComplete = status === 'ready';
  const total = isComplete ? feed.length : isPlain ? plainFeedCount : 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  useEffect(() => {
    if (isComplete && page > totalPages) setFeed({ filters, page: totalPages });
  }, [isComplete, page, totalPages, filters, setFeed]);

  /** `moveFocus`: the control that was pressed disappears, so keyboard focus goes to the list. */
  const showFeed = (next: { filters: FeedFilters; page: number }, moveFocus = false) => {
    setFeed(next);
    window.scrollTo(0, 0);
    if (moveFocus) feedRef.current?.focus({ preventScroll: true });
  };
  const changeFilters = (next: FeedFilters) => showFeed({ filters: next, page: 1 });
  const resetFilters = () => showFeed({ filters: DEFAULT_FILTERS, page: 1 }, true);

  useFeedShortcuts({ articles, isPanelOpen: openPanel !== null, onClosePanel: closePanel, onSave: toggleBookmark });

  const sortLabels = useSortLabels();
  const activeFilterCount = countActiveFilters(filters);
  /** The active tab already says it; no chip needed. */
  const isOneCategory = activeFilterCount === 1 && filters.categories.length === 1;
  const heading = isOneCategory
    ? getCategoryLabel(filters.categories[0], lang)
    : activeFilterCount > 0 ? t.homeFeedFiltered : sortLabels[filters.sort];

  return (
    <div className="flex min-h-screen flex-col">
      {urlListener}
      <Navbar onGoHome={() => changeFilters(DEFAULT_FILTERS)} onOpenSearch={openSearch} onOpenBookmarks={() => setOpenPanel('saved')} />

      <div className="sticky top-14 z-30 border-b border-line bg-canvas">
        <div className={`${container} flex items-center gap-1`}>
          <CategoryFilter
            categories={CANONICAL_CATEGORIES}
            selected={filters.categories}
            onSelect={(categories) => changeFilters({ ...filters, categories })}
          />
          <FeedToolbar
            sort={filters.sort}
            hasQuery={filters.query.trim() !== ''}
            onSortChange={(sort) => changeFilters({ ...filters, sort })}
            activeFilterCount={isOneCategory ? 0 : activeFilterCount}
            onOpenFilters={() => setOpenPanel('filters')}
          />
        </div>
      </div>

      <main className={`${container} flex-1 pb-10`}>
        <h1 className="sr-only">ClearWind. {t.subTagline}</h1>
        {isFrontPage && <TopStories stories={topStories} articles={articles} convergence={convergence} clock={clock} />}

        <div ref={feedRef} tabIndex={-1} role="region" aria-label={t.homeFeed} className="focus:outline-none">
          {!isPlain && (
            <div className="pt-5">
              <h2 className="text-xl font-extrabold">
                {heading}
                {isComplete && (
                  <span className="ml-3 text-sm font-normal text-muted tabular-nums" role="status">
                    {feed.length} {feed.length === 1 ? t.articleCountOne : t.articlesCount}
                  </span>
                )}
              </h2>
              {!isOneCategory && (
                <div className="mt-3 empty:hidden">
                  <ActiveFilters filters={filters} onChange={changeFilters} onReset={resetFilters} />
                </div>
              )}
            </div>
          )}
          <FeedList
            stories={feed.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
            status={isFrontPage ? 'ready' : status}
            isByDay={filters.sort === 'latest'}
            showCategory={!isOneCategory}
            convergence={convergence}
            clock={clock}
            onReset={resetFilters}
            onRetry={retry}
          />
          <Pagination page={page} totalPages={totalPages} onChange={(next) => showFeed({ filters, page: next }, true)} />
        </div>
      </main>

      <Footer />

      <BookmarkDrawer isOpen={openPanel === 'saved'} onClose={closePanel} allArticles={articles} status={status} onRetry={retry} />
      <SpotlightSearchModal
        isOpen={openPanel === 'search' || openPanel === 'filters'}
        startWithFilters={openPanel === 'filters'}
        onClose={closePanel}
        articles={articles}
        convergence={convergence}
        status={status}
        onRetry={retry}
        filters={filters}
        onApply={(next) => showFeed({ filters: next, page: 1 }, true)}
      />
    </div>
  );
};
