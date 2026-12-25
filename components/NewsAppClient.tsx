'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { CheckCheck, Headphones } from 'lucide-react';
import { CANONICAL_CATEGORIES, type NewsItem } from '@/types/news';
import { countActiveFilters, DEFAULT_FILTERS, toggleValue, type FeedFilters } from '@/lib/filters';
import { countRecent, orderFeed, pickDiscussed, pickTopOfWeek, TICKER_SIZE, TOP_WEEK_SIZE } from '@/lib/home_feed';
import { focusFeed, scrollBehavior } from '@/lib/scroll';
import { filterArticles } from '@/lib/search_engine';
import { useDailyBriefingPlaylist } from '@/lib/speech_synthesizer';
import { topTopics } from '@/lib/topics';
import { computeMultiSourceConvergence } from '@/lib/trend_clustering';
import { useBilingual } from './BilingualContext';
import { ActiveFilters } from './ActiveFilters';
import { CategoryFilter } from './CategoryFilter';
import { FeedToolbar, ViewToggle } from './FeedToolbar';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { DiscussionTicker } from './home/DiscussionTicker';
import { FeedList } from './home/FeedList';
import { HomeHero } from './home/HomeHero';
import { HomeSidebar } from './home/HomeSidebar';
import { Pagination } from './home/Pagination';
import { TopicChips } from './home/TopicChips';
import { iconButton } from './home/styles';
import { useAudioQueue } from './home/useAudioQueue';
import { useFeedShortcuts } from './home/useFeedShortcuts';
import { useFeedUrl } from './home/useFeedUrl';
import { useFullFeed } from './home/useFullFeed';
import { useReadingGoal } from './home/useReadingGoal';

const NewsDetailModal = dynamic(() => import('./NewsDetailModal').then((m) => m.NewsDetailModal), { ssr: false });
const BookmarkDrawer = dynamic(() => import('./BookmarkDrawer').then((m) => m.BookmarkDrawer), { ssr: false });
const ShortcutsModal = dynamic(() => import('./ShortcutsModal').then((m) => m.ShortcutsModal), { ssr: false });
const SpotlightSearchModal = dynamic(() => import('./SpotlightSearchModal').then((m) => m.SpotlightSearchModal), { ssr: false });
const DailyBriefingPlayer = dynamic(() => import('./DailyBriefingPlayer').then((m) => m.DailyBriefingPlayer), { ssr: false });

const TOPIC_COUNT = 14;
/** One wide story plus six pairs. */
const PAGE_SIZE = 13;
/** Longest list the player takes from the feed at once. */
const MAX_PLAYLIST = 30;

interface NewsAppClientProps {
  /** Stories for the first paint; the rest arrives from /api/feed. */
  initialArticles: NewsItem[];
  /** Decided on the server so the page is identical before and after hydration. */
  briefingIds: string[];
  initialRecentCount: number;
  /** Server clock (epoch ms) used until the full feed is here. */
  renderedAt: number;
}

export const NewsAppClient: React.FC<NewsAppClientProps> = ({ initialArticles, briefingIds, initialRecentCount, renderedAt }) => {
  const {
    lang, setLang, t, viewMode, setViewMode, toggleTheme,
    readArticles, isRead, markAsRead, markAllAsRead, bookmarks, toggleBookmark, backfillBookmarks, isBookmarked,
  } = useBilingual();
  const { articles, isFeedComplete } = useFullFeed(initialArticles);
  const { filters, setFilters, page, setPage, activeArticle, setActiveArticle } = useFeedUrl(articles, isFeedComplete);
  const { queueIds, queue, toggleQueue, clearQueue } = useAudioQueue(articles);
  const { readToday, recordRead } = useReadingGoal();

  const [now, setNow] = useState(renderedAt);
  useEffect(() => {
    if (isFeedComplete) setNow(Date.now());
  }, [isFeedComplete]);

  const [autoPlayAudio, setAutoPlayAudio] = useState(false);
  const [openPanel, setOpenPanel] = useState<'saved' | 'shortcuts' | 'search' | 'filters' | null>(null);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const closePanel = useCallback(() => setOpenPanel(null), []);
  const openSearch = useCallback(() => setOpenPanel('search'), []);
  /** One dialog, two entrances: the filter button opens it with the filters in view. */
  const isSearchOpen = openPanel === 'search' || openPanel === 'filters';

  const briefing = useMemo(
    () => briefingIds.map((id) => articles.find((a) => a.id === id)).filter((a): a is NewsItem => Boolean(a)),
    [briefingIds, articles]
  );
  const player = useDailyBriefingPlaylist(briefing, lang);

  // Give legacy id-only bookmarks a snapshot while their article is still loaded.
  useEffect(() => {
    backfillBookmarks(articles);
  }, [articles, bookmarks, backfillBookmarks]);

  const openArticle = useCallback(
    (article: NewsItem, autoPlay = false) => {
      if (autoPlay && player.isPlaying) player.stop();
      markAsRead(article.id);
      recordRead(article.id);
      setActiveArticle(article);
      setAutoPlayAudio(autoPlay);
    },
    [player, markAsRead, recordRead, setActiveArticle]
  );
  const selectArticle = useCallback((article: NewsItem) => openArticle(article), [openArticle]);
  const listenArticle = useCallback((article: NewsItem) => openArticle(article, true), [openArticle]);

  // Feed
  const activeFilterCount = countActiveFilters(filters);
  /** The hero belongs to the plain front page; its stories are then left out of the feed on every page. */
  const isFrontPage = activeFilterCount === 0 && filters.sort === 'latest';
  const heroIds = useMemo(() => new Set(briefingIds), [briefingIds]);
  const convergence = useMemo(() => computeMultiSourceConvergence(articles), [articles]);
  const openArticleId = activeArticle?.id;
  const feed = useMemo(() => {
    const found = filterArticles(articles, filters, { isRead, isSaved: isBookmarked, now, keepId: openArticleId });
    return orderFeed(isFrontPage ? found.filter((a) => !heroIds.has(a.id)) : found, filters.sort, convergence);
  }, [articles, filters, isRead, isBookmarked, now, openArticleId, isFrontPage, heroIds, convergence]);

  const totalPages = Math.max(1, Math.ceil(feed.length / PAGE_SIZE));
  // Keep the page in range when the list shrinks; before the full feed is here a high page may still be valid.
  useEffect(() => {
    if (isFeedComplete && page > totalPages) setPage(totalPages);
  }, [isFeedComplete, page, totalPages, setPage]);
  const pageStories = useMemo(() => feed.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [feed, page]);

  const categories = useMemo(() => {
    const existing = new Set(articles.map((a) => a.category));
    const canonical: readonly string[] = CANONICAL_CATEGORIES;
    return [...canonical.filter((c) => existing.has(c)), ...Array.from(existing).filter((c) => !canonical.includes(c))];
  }, [articles]);
  const topics = useMemo(() => {
    const top = topTopics(articles.map((a) => a.tags), TOPIC_COUNT);
    // A topic picked in the search dialog stays visible here, so it can be switched off again.
    const extra = filters.tags.filter((tag) => !top.some((topic) => topic.tag === tag));
    return [...extra.map((tag) => ({ tag, count: articles.filter((a) => a.tags.includes(tag)).length })), ...top];
  }, [articles, filters.tags]);
  const discussed = useMemo(() => pickDiscussed(articles, TICKER_SIZE, now), [articles, now]);
  const topOfWeek = useMemo(() => pickTopOfWeek(articles, convergence, heroIds, TOP_WEEK_SIZE, now), [articles, convergence, heroIds, now]);
  const hasUnread = useMemo(() => {
    const read = new Set(readArticles);
    return articles.some((a) => !read.has(a.id));
  }, [articles, readArticles]);

  // Scrolling waits for the new list: leaving or returning to the front page changes the height above the feed.
  const pendingScroll = useRef<'feed' | 'focus' | 'top' | null>(null);
  useEffect(() => {
    setFocusedIndex(-1);
    const target = pendingScroll.current;
    pendingScroll.current = null;
    if (target === 'focus') focusFeed();
    else if (target === 'top') window.scrollTo({ top: 0, behavior: scrollBehavior() });
    else if (target === 'feed') document.getElementById('news-feed-container')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  }, [page, filters]);

  const changeFilters = useCallback(
    (next: FeedFilters, scrollTo: 'feed' | 'focus' | 'top' = 'feed') => {
      pendingScroll.current = scrollTo;
      setFilters(next);
    },
    [setFilters]
  );
  const resetFilters = useCallback(() => changeFilters({ ...DEFAULT_FILTERS }, 'focus'), [changeFilters]); // the button that was pressed disappears
  const toggleTag = (tag: string) => changeFilters({ ...filters, tags: toggleValue(filters.tags, tag) });
  const changePage = (next: number) => {
    if (next < 1 || next > totalPages || next === page) return;
    pendingScroll.current = 'feed';
    setPage(next);
  };

  // Audio
  const isSpeaking = player.isPlaying && !player.isPaused;
  const playList = (stories: NewsItem[], title: string) => {
    if (stories.length === 0) return;
    player.playCustomList(stories, title);
    setIsPlayerOpen(true);
  };
  const playOrPauseBriefing = () => {
    if (!player.isPlaying) playList(briefing, t.dailyBriefingTitle);
    else if (player.isPaused) player.resume();
    else player.pause();
  };

  // Reader: next/previous follow the list on screen
  const readerList = useMemo(
    () => (openArticleId && !feed.some((a) => a.id === openArticleId) ? articles : feed),
    [openArticleId, feed, articles]
  );
  const readerIndex = openArticleId ? readerList.findIndex((a) => a.id === openArticleId) : -1;
  const openNeighbour = (offset: 1 | -1) => {
    const neighbour = readerIndex >= 0 ? readerList[readerIndex + offset] : undefined;
    if (neighbour) openArticle(neighbour, autoPlayAudio);
  };

  useEffect(() => {
    const story = pageStories[focusedIndex];
    if (story) document.getElementById(`article-card-${story.id}`)?.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' });
  }, [focusedIndex, pageStories]);

  useFeedShortcuts({
    stories: pageStories,
    focusedIndex,
    setFocusedIndex,
    isSearchOpen,
    isPanelOpen: Boolean(activeArticle) || openPanel !== null,
    // Esc never hides the audio player: speech would keep running with no controls.
    onEscape: () => (openPanel ? closePanel() : setFocusedIndex(-1)),
    onOpen: selectArticle,
    onListen: listenArticle,
    onSave: toggleBookmark,
    onOpenSaved: () => setOpenPanel('saved'),
    onToggleBriefing: () => {
      if (isPlayerOpen && player.isPlaying) {
        player.stop();
        setIsPlayerOpen(false);
      } else {
        playList(briefing, t.dailyBriefingTitle);
      }
    },
    onToggleView: () => setViewMode(viewMode === 'grid' ? 'compact' : 'grid'),
    onToggleLang: () => setLang(lang === 'vi' ? 'en' : 'vi'),
    onToggleTheme: toggleTheme,
    onPrevPage: () => changePage(page - 1),
    onNextPage: () => changePage(page + 1),
    onShowHelp: () => setOpenPanel('shortcuts'),
  });

  const sortTitles: Record<FeedFilters['sort'], string> = {
    latest: t.tabLatest, trending: t.tabTrending, forYou: t.tabForYou, relevance: t.homeSortRelevance, discussed: t.homeSortDiscussed,
  };
  const knownTotal = isFeedComplete ? feed.length : null;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-body">
      <Navbar
        onGoHome={() => {
          changeFilters({ ...DEFAULT_FILTERS }, 'top');
        }}
        onOpenSearch={openSearch}
        onOpenBookmarks={() => setOpenPanel('saved')}
        onToggleBriefing={playOrPauseBriefing}
        isBriefingPlaying={isSpeaking}
        onOpenShortcuts={() => setOpenPanel('shortcuts')}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-12 pt-2 sm:px-6 sm:pt-3 lg:px-8">
        <h1 className="sr-only">ClearWind. {t.subTagline}</h1>
        {isFrontPage && page === 1 && (
          <>
            <HomeHero
              stories={briefing}
              recentCount={isFeedComplete ? countRecent(articles, 24, now) : initialRecentCount}
              readToday={readToday}
              player={player}
              onPlay={playOrPauseBriefing}
              onSelectArticle={selectArticle}
              onListen={listenArticle}
              queueIds={queueIds}
              onToggleAudioQueue={toggleQueue}
            />
            <DiscussionTicker stories={discussed} onSelectArticle={selectArticle} />
          </>
        )}

        <div className="sticky top-16 z-30 -mx-4 mt-3 flex items-center gap-1 border-b border-line-strong bg-canvas pl-1 pr-2 sm:-mx-6 sm:gap-3 sm:px-3 lg:mx-0 lg:-ml-3 lg:px-0">
          <CategoryFilter categories={categories} selected={filters.categories} onSelect={(next) => changeFilters({ ...filters, categories: next })} />
          <FeedToolbar
            sort={filters.sort}
            hasQuery={filters.query.trim() !== ''}
            onSortChange={(sort) => changeFilters({ ...filters, sort })}
            activeFilterCount={activeFilterCount}
            onOpenFilters={() => setOpenPanel('filters')}
          />
        </div>

        <div id="news-feed-container" tabIndex={-1} aria-label={t.shortcutsFeed} role="region" className="scroll-mt-32 focus:outline-none">
          <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pt-3 sm:-mx-6 sm:px-6 lg:hidden" role="group" aria-label={t.techTags}>
            <TopicChips topics={topics} selected={filters.tags} onToggle={toggleTag} />
          </div>

          <div className="pt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10 lg:pt-6">
            <section aria-labelledby="feed-title" className="min-w-0">
              <div className="mb-3 empty:hidden">
                <ActiveFilters filters={filters} onChange={changeFilters} onReset={resetFilters} />
              </div>
              <div className="flex min-h-[40px] items-center gap-1 sm:mb-3">
                <h2 id="feed-title" className="mr-auto text-xl font-extrabold tracking-[-0.025em] text-body sm:text-2xl">
                  {activeFilterCount > 0 ? t.homeFeedFiltered : sortTitles[filters.sort]}
                  {knownTotal !== null && (
                    <span className="ml-2.5 text-sm font-medium tracking-normal text-faint tabular-nums" role="status">
                      {knownTotal} {knownTotal === 1 ? t.articleCountOne : t.articlesCount}
                    </span>
                  )}
                </h2>
                <button type="button" onClick={() => playList(feed.slice(0, MAX_PLAYLIST), t.filteredPlaylist)} disabled={feed.length === 0} className={`${iconButton} disabled:opacity-40`} aria-label={t.playFilteredList} title={t.playFilteredList}>
                  <Headphones className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
                {hasUnread && (
                  <button type="button" onClick={() => markAllAsRead(articles.map((a) => a.id))} className={iconButton} aria-label={t.markAllRead} title={t.markAllRead}>
                    <CheckCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>
                )}
                <ViewToggle className="sm:hidden" />
              </div>

              <FeedList
                stories={pageStories}
                listKey={JSON.stringify([filters, page])}
                isLoading={!isFeedComplete}
                focusedIndex={focusedIndex}
                convergence={convergence}
                queueIds={queueIds}
                onToggleAudioQueue={toggleQueue}
                onSelectArticle={selectArticle}
                onListen={listenArticle}
                onReset={resetFilters}
              />
              <Pagination page={page} totalPages={totalPages} onChange={changePage} />
            </section>

            <HomeSidebar
              topStories={topOfWeek}
              onSelectArticle={selectArticle}
              topics={topics}
              selectedTags={filters.tags}
              onToggleTag={toggleTag}
              queue={queue}
              isPlaying={isSpeaking}
              onPlayQueue={() => playList(queue, t.customPlaylist)}
              onRemoveFromQueue={toggleQueue}
              onClearQueue={clearQueue}
            />
          </div>
        </div>
      </main>

      <Footer />

      <NewsDetailModal
        article={activeArticle}
        onClose={() => {
          setActiveArticle(null);
          setAutoPlayAudio(false);
        }}
        allArticles={articles}
        onSelectArticle={selectArticle}
        autoPlayAudio={autoPlayAudio}
        currentIndex={readerIndex}
        totalArticles={readerList.length}
        hasNext={readerIndex >= 0 && readerIndex < readerList.length - 1}
        hasPrev={readerIndex > 0}
        onNext={() => openNeighbour(1)}
        onPrev={() => openNeighbour(-1)}
      />
      <BookmarkDrawer isOpen={openPanel === 'saved'} onClose={closePanel} allArticles={articles} onSelectArticle={selectArticle} />
      <ShortcutsModal isOpen={openPanel === 'shortcuts'} onClose={closePanel} />
      <SpotlightSearchModal
        isOpen={isSearchOpen}
        startWithFilters={openPanel === 'filters'}
        onClose={closePanel}
        articles={articles}
        filters={filters}
        onApply={(next) => changeFilters(next, 'focus')}
        onSelectArticle={selectArticle}
      />
      <DailyBriefingPlayer
        articles={player.playlistArticles.length > 0 ? player.playlistArticles : briefing}
        player={player}
        isOpen={isPlayerOpen}
        onClose={() => setIsPlayerOpen(false)}
        onOpenArticleDetail={selectArticle}
      />
    </div>
  );
};
