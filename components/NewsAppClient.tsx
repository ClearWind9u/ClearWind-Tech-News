'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { CANONICAL_CATEGORIES, getCategoryLabel, type NewsItem } from '@/types/news';
import { replaceMutedTop } from '@/lib/briefing';
import { PAGE_SIZE } from '@/lib/feed';
import { readerClock, vietnamClock } from '@/lib/feed_days';
import { countActiveFilters, DEFAULT_FILTERS, type FeedFilters } from '@/lib/filters';
import { isFollowingFeed } from '@/lib/follows';
import { isPlainFeed, needsFullFeed, orderFeed } from '@/lib/home_feed';
import { findReadMarker, newestDate, type DatedStory } from '@/lib/last_visit';
import { filterArticles } from '@/lib/search_engine';
import { convergenceFromGroups } from '@/lib/trend_clustering';
import { useBilingual } from './BilingualContext';
import { ActiveFilters } from './ActiveFilters';
import { CategoryFilter } from './CategoryFilter';
import { FeedToolbar, useSortLabels } from './FeedToolbar';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { FeedList } from './home/FeedList';
import { FeedNotice } from './home/FeedNotice';
import { Pagination } from './home/Pagination';
import { TopStories } from './home/TopStories';
import { container, focusRing } from './home/styles';
import { useFeedShortcuts } from './home/useFeedShortcuts';
import { useFeedUrl } from './home/useFeedUrl';
import { useFullFeed } from './home/useFullFeed';
import { useVisit } from './useVisit';

const BookmarkDrawer = dynamic(() => import('./BookmarkDrawer').then((m) => m.BookmarkDrawer), { ssr: false });
const FollowDialog = dynamic(() => import('./home/FollowDialog').then((m) => m.FollowDialog), { ssr: false });
const SpotlightSearchModal = dynamic(() => import('./SpotlightSearchModal').then((m) => m.SpotlightSearchModal), { ssr: false });

/** Topics of the Following feed when it was last on screen; kept while the reader opens a story. */
let topicsOnScreen: string[] | null = null;

interface NewsAppClientProps {
  /** Everything the plain front page shows; the rest arrives from /api/feed when it is needed. */
  initialArticles: NewsItem[];
  /** Lead first. Decided on the server so the page is identical before and after hydration. */
  topStoryIds: string[];
  /** Ids of stories that report the same event. Too slow to compute in the browser. */
  storyGroups: string[][];
  /** Stories in the plain feed, the top stories not counted. */
  plainFeedCount: number;
  /** Time and source of the newest stories, top stories included. */
  recentStories: DatedStory[];
  /** Server clock (epoch ms). */
  renderedAt: number;
}

export const NewsAppClient: React.FC<NewsAppClientProps> = ({ initialArticles, topStoryIds, storyGroups, plainFeedCount, recentStories, renderedAt }) => {
  const { lang, t, bookmarks, isRead, isBookmarked, toggleBookmark, backfillBookmarks, follows, saveFollows, isRestored } = useBilingual();
  const { filters, page, isReady, setFeed, urlListener } = useFeedUrl();
  const [openPanel, setOpenPanel] = useState<'saved' | 'search' | 'filters' | 'follows' | null>(null);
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

  const { topics, mutedSources } = follows;
  const isEverythingNeeded = needsFullFeed(filters, page, openPanel !== null, mutedSources.length > 0);
  const { articles, groups, status, retry } = useFullFeed(initialArticles, storyGroups, isEverythingNeeded);
  const convergence = useMemo(() => convergenceFromGroups(articles, groups), [articles, groups]);

  // Give legacy id-only bookmarks a snapshot while their article is still loaded.
  useEffect(() => {
    backfillBookmarks(articles);
  }, [articles, bookmarks, backfillBookmarks]);

  const isPlain = isPlainFeed(filters);
  const isFrontPage = isPlain && page === 1;
  const isFollowing = isFollowingFeed(filters, topics);
  const found = useMemo(
    () => filterArticles(articles, filters, { isRead, isSaved: isBookmarked, mutedSources, now: clock.now }),
    [articles, filters, isRead, isBookmarked, mutedSources, clock]
  );
  const topStories = useMemo(() => {
    if (!isPlain) return [];
    return replaceMutedTop(topStoryIds.flatMap((id) => articles.find((a) => a.id === id) ?? []), found, mutedSources);
  }, [isPlain, topStoryIds, articles, found, mutedSources]);
  // The front page shows the top stories above the feed, so they are left out of it on every page.
  const feed = useMemo(
    () => orderFeed(found.filter((a) => !topStories.includes(a)), filters.sort, convergence),
    [found, topStories, filters.sort, convergence]
  );
  const visibleArticles = useMemo(() => articles.filter((a) => !mutedSources.includes(a.sourceName)), [articles, mutedSources]);

  const isComplete = status === 'ready';
  const total = isComplete ? feed.length : isPlain ? plainFeedCount : 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  /** The newest stories the plain feed has, known in full before the feed itself is. */
  const latestStories = useMemo(
    () => (isComplete && isPlain ? found : recentStories.filter((story) => !mutedSources.includes(story.sourceName))),
    [isComplete, isPlain, found, recentStories, mutedSources]
  );
  const marker = useVisit(isReady && isFrontPage ? newestDate(latestStories, clock.now) : null);
  const { newCount, lastNewId } = findReadMarker(isPlain ? marker : null, latestStories, feed, topStories, clock.now);

  // The topics can change in the dialog, on an article page or in another tab: Following stays Following.
  useEffect(() => {
    if (!isReady || !isRestored) return;
    if (isFollowing) topicsOnScreen = topics;
    else if (topicsOnScreen && isFollowingFeed(filters, topicsOnScreen)) setFeed({ filters: { ...filters, tags: topics }, page: 1 });
    else topicsOnScreen = null;
  }, [isReady, isRestored, isFollowing, topics, filters, setFeed]);

  useEffect(() => {
    if (isComplete && page > totalPages) setFeed({ filters, page: totalPages });
  }, [isComplete, page, totalPages, filters, setFeed]);

  /** Changes of filter, order or page made here; loading the page and coming Back are not among them. */
  const [feedChanges, setFeedChanges] = useState(0);
  /** `moveFocus`: the control that was pressed disappears, so keyboard focus goes to the list. */
  const showFeed = (next: { filters: FeedFilters; page: number }, moveFocus = false) => {
    setFeed(next);
    setFeedChanges((count) => count + 1);
    window.scrollTo(0, 0);
    if (moveFocus) feedRef.current?.focus({ preventScroll: true });
  };
  const changeFilters = (next: FeedFilters) => showFeed({ filters: next, page: 1 });
  const resetFilters = () => showFeed({ filters: DEFAULT_FILTERS, page: 1 }, true);

  /** The state before the dialog decides where closing it leads. */
  const beforeDialog = useRef({ isFollowing: false, hasTopics: false });
  const openFollows = () => {
    beforeDialog.current = { isFollowing, hasTopics: topics.length > 0 };
    setOpenPanel('follows');
  };
  const openFollowing = () => (topics.length > 0 ? changeFilters({ ...DEFAULT_FILTERS, tags: topics }) : openFollows());
  const closeFollows = () => {
    closePanel();
    // The button that opened the dialog may be gone; when it is not, the dialog gives the focus back to it.
    feedRef.current?.focus({ preventScroll: true });
    const before = beforeDialog.current;
    if (topics.length > 0 && !isFollowing && (before.isFollowing || !before.hasTopics)) openFollowing();
  };
  /** Stories the Following feed would show; the dialog says so before it opens. */
  const followingCount = useMemo(() => {
    if (openPanel !== 'follows' || topics.length === 0) return 0;
    return filterArticles(articles, { ...DEFAULT_FILTERS, tags: topics }, { isRead, isSaved: isBookmarked, mutedSources, now: clock.now }).length;
  }, [openPanel, articles, topics, isRead, isBookmarked, mutedSources, clock]);

  const canEditEmpty = isFollowing || (isPlain && mutedSources.length > 0);
  const empty = canEditEmpty
    ? { title: isFollowing ? t.homeFollowEmpty : t.homeMuteEmpty, hint: t.homeFollowEmptyHint, action: t.homeFollowEdit, onAction: openFollows }
    : { title: t.noResults, hint: t.noResultsHint, action: t.resetFilters, onAction: resetFilters };

  useFeedShortcuts({ articles, isPanelOpen: openPanel !== null, onClosePanel: openPanel === 'follows' ? closeFollows : closePanel, onSave: toggleBookmark });

  // With muted sources the first stories are only part of the page, but already worth showing.
  const listStatus = isFrontPage && (feed.length > 0 || !isEverythingNeeded) ? 'ready' : status;

  const sortLabels = useSortLabels();
  const activeFilterCount = countActiveFilters(filters);
  /** The active tab already says it; no chip needed. */
  const isOneCategory = activeFilterCount === 1 && filters.categories.length === 1;
  const heading = isFollowing ? t.homeFollowing
    : isOneCategory ? getCategoryLabel(filters.categories[0], lang)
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
            // Leaving Following: its topics are not a filter the reader chose for the other tabs.
            onSelect={(categories) => changeFilters({ ...filters, categories, tags: isFollowing ? [] : filters.tags })}
            isFollowing={isFollowing}
            onOpenFollowing={openFollowing}
            followingOpensDialog={topics.length === 0}
          />
          <FeedToolbar
            sort={filters.sort}
            hasQuery={filters.query.trim() !== ''}
            onSortChange={(sort) => changeFilters({ ...filters, sort })}
            activeFilterCount={isOneCategory || isFollowing ? 0 : activeFilterCount}
            onOpenFilters={() => setOpenPanel('filters')}
          />
        </div>
      </div>

      <main className={`${container} flex-1 pb-10`}>
        <h1 className="sr-only">ClearWind. {t.subTagline}</h1>
        {isFrontPage && <TopStories stories={topStories} articles={visibleArticles} convergence={convergence} clock={clock} />}

        <div ref={feedRef} tabIndex={-1} role="region" aria-label={t.homeFeed} className="focus:outline-none">
          {!isPlain && (
            <div className="pt-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold">
                  {heading}
                  {isComplete && (
                    <span className="ml-3 text-sm font-normal text-muted tabular-nums" role="status">
                      {feed.length} {feed.length === 1 ? t.articleCountOne : t.articlesCount}
                    </span>
                  )}
                </h2>
                {isFollowing && (
                  <button type="button" onClick={openFollows} aria-haspopup="dialog" className={`-my-2 min-h-[44px] shrink-0 rounded text-sm font-semibold text-accent underline-offset-4 hover:underline ${focusRing}`}>
                    {t.homeFollowEdit}
                  </button>
                )}
              </div>
              {!isOneCategory && !isFollowing && (
                <div className="mt-3 empty:hidden">
                  <ActiveFilters filters={filters} onChange={changeFilters} onReset={resetFilters} />
                </div>
              )}
            </div>
          )}
          {/* Without the stories of muted sources the first page is short until the rest arrives. */}
          {isFrontPage && status === 'failed' && feed.length > 0 && <FeedNotice status={status} onRetry={retry} />}
          {/* The key replays the entrance; stories that had to load get it when they arrive. */}
          <div key={`${feedChanges} ${listStatus}`} className={feedChanges > 0 && listStatus === 'ready' ? 'list-in' : ''}>
            <FeedList
              stories={feed.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
              status={listStatus}
              isByDay={filters.sort === 'latest'}
              showCategory={!isOneCategory}
              convergence={convergence}
              clock={clock}
              empty={empty}
              onRetry={retry}
              newCount={page === 1 ? newCount : 0}
              lastNewId={lastNewId}
            />
          </div>
          <Pagination page={page} totalPages={totalPages} onChange={(next) => showFeed({ filters, page: next }, true)} />
        </div>
      </main>

      <Footer />

      <BookmarkDrawer isOpen={openPanel === 'saved'} onClose={closePanel} allArticles={articles} status={status} onRetry={retry} />
      {openPanel === 'follows' && (
        <FollowDialog onClose={closeFollows} articles={articles} status={status} onRetry={retry} onChange={saveFollows} storyCount={followingCount} />
      )}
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
