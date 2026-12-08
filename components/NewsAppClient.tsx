'use client';

import React, { useState, useMemo, useEffect, useCallback, useRef, useTransition } from 'react';
import {
  NewsDatabase,
  NewsDatabaseSchema,
  NewsItem,
  TimeFilterOption,
  isArticleInTimeRange,
  DEFAULT_TIME_FILTER,
  isTimeFilterOption,
  CANONICAL_CATEGORIES,
} from '@/types/news';
import { Navbar } from './Navbar';
import { DailyBriefingWidget } from './DailyBriefingWidget';
import { CategoryFilter } from './CategoryFilter';
import { FeedToolbar } from './FeedToolbar';
import { NewsCard } from './NewsCard';
import { NewsRowCompact } from './NewsRowCompact';
import { Footer } from './Footer';
import { useBilingual, SortOption } from './BilingualContext';
import {
  mergeFeeds,
} from '@/lib/feed';
import { pickDailyBriefing } from '@/lib/briefing';
import { topTopics } from '@/lib/topics';
import { focusFeed, scrollBehavior } from '@/lib/scroll';
import dynamic from 'next/dynamic';

const NewsDetailModal = dynamic(
  () => import('./NewsDetailModal').then((m) => m.NewsDetailModal),
  { ssr: false }
);
const BookmarkDrawer = dynamic(
  () => import('./BookmarkDrawer').then((m) => m.BookmarkDrawer),
  { ssr: false }
);
const ShortcutsModal = dynamic(
  () => import('./ShortcutsModal').then((m) => m.ShortcutsModal),
  { ssr: false }
);
const SpotlightSearchModal = dynamic(
  () => import('./SpotlightSearchModal').then((m) => m.SpotlightSearchModal),
  { ssr: false }
);
const DailyBriefingPlayer = dynamic(
  () => import('./DailyBriefingPlayer').then((m) => m.DailyBriefingPlayer),
  { ssr: false }
);
import { useDailyBriefingPlaylist } from '@/lib/speech_synthesizer';
import { matchSearchQuery, matchTechnologyTag } from '@/lib/search_utils';
import { computeMultiSourceConvergence, getEffectiveHotScore } from '@/lib/trend_clustering';

const TOP_TAG_COUNT = 14;
const PAGE_SIZE = 12;

const pageButton =
  'inline-flex min-h-[36px] items-center justify-center rounded-lg text-sm disabled:opacity-40 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400';

function parseSort(value: string | null): SortOption {
  return value === 'trending' || value === 'forYou' ? value : 'latest';
}

type OriginFilter = 'all' | 'vietnam' | 'global';

interface FeedFilters {
  category: string;
  origin: OriginFilter;
  time: TimeFilterOption;
  sort: SortOption;
  hideRead: boolean;
  tag: string | null;
  query: string;
  page: number;
}

/** Reads every feed filter from the URL; missing or invalid values fall back to the defaults. */
function readFiltersFromUrl(params: URLSearchParams): FeedFilters {
  const origin = params.get('origin');
  const time = params.get('time');
  const page = parseInt(params.get('page') ?? '', 10);
  return {
    category: params.get('category') ?? 'all',
    origin: origin === 'vietnam' || origin === 'global' ? origin : 'all',
    time: isTimeFilterOption(time) ? time : DEFAULT_TIME_FILTER,
    sort: parseSort(params.get('sort')),
    // `sort=unread` is the pre-2026-12 form of the unread toggle.
    hideRead: params.get('unread') === '1' || params.get('sort') === 'unread',
    tag: params.get('tag'),
    query: params.get('q') ?? '',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** Identity of the filters that decide which articles are listed (page excluded). */
function filterKey(f: Omit<FeedFilters, 'page'>): string {
  return JSON.stringify([f.category, f.origin, f.time, f.sort, f.hideRead, f.tag, f.query.trim()]);
}

function areParamsEqual(searchString: string, newParams: URLSearchParams): boolean {
  const currentParams = new URLSearchParams(searchString);
  const currentKeys = Array.from(currentParams.keys()).sort();
  const newKeys = Array.from(newParams.keys()).sort();

  if (currentKeys.length !== newKeys.length) return false;
  for (let i = 0; i < currentKeys.length; i++) {
    if (currentKeys[i] !== newKeys[i]) return false;
    if (currentParams.get(currentKeys[i]) !== newParams.get(newKeys[i])) return false;
  }
  return true;
}
import {
  SearchX,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import { getPersonalizedRecommendations } from '@/lib/user_interest_tracker';

interface NewsAppClientProps {
  initialData: NewsDatabase;
}

export const NewsAppClient: React.FC<NewsAppClientProps> = ({
  initialData,
}) => {
  const {
    lang,
    setLang,
    t,
    viewMode,
    setViewMode,
    toggleTheme,
    selectedTag,
    setSelectedTag,
    readArticles,
    isRead,
    markAsRead,
    markAllAsRead,
    bookmarks,
    toggleBookmark,
    backfillBookmarks,
    sortOption,
    setSortOption,
    timeFilter,
    setTimeFilter,
  } = useBilingual();

  // First paint uses the server-selected subset; the full feed replaces it once /api/feed responds.
  const [articles, setArticles] = useState<NewsItem[]>(initialData.articles);
  const [isFeedComplete, setIsFeedComplete] = useState(false);
  const pendingArticleIdRef = useRef<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/feed', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: { articles?: unknown }) => {
        const parsed = NewsDatabaseSchema.shape.articles.safeParse(data.articles);
        if (parsed.success) setArticles((prev) => mergeFeeds(prev, parsed.data));
        else console.warn('[NewsAppClient] /api/feed returned invalid articles; keeping the initial subset');
        setIsFeedComplete(true);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        console.warn('[NewsAppClient] Full feed failed to load; showing the initial subset:', err);
        setIsFeedComplete(true);
      });
    return () => controller.abort();
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [hideRead, setHideRead] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedOrigin, setSelectedOrigin] = useState<'all' | 'vietnam' | 'global'>('all');
  const [activeArticle, setActiveArticle] = useState<NewsItem | null>(null);
  const [autoPlayAudio, setAutoPlayAudio] = useState(false);
  const [isBookmarkDrawerOpen, setIsBookmarkDrawerOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [isBriefingOpen, setIsBriefingOpen] = useState(false);
  const [focusedCardIndex, setFocusedCardIndex] = useState<number>(-1);

  // One "today's briefing" for every entry point: the widget, the navbar button and the P shortcut.
  const briefingArticles = useMemo(() => pickDailyBriefing(articles), [articles]);
  const briefingPlayer = useDailyBriefingPlaylist(briefingArticles, lang);

  const handleOpenArticle = useCallback(
    (art: NewsItem, autoPlay = false) => {
      if (autoPlay && briefingPlayer.isPlaying) {
        briefingPlayer.stop();
      }
      markAsRead(art.id);
      setActiveArticle(art);
      setAutoPlayAudio(autoPlay);
    },
    [briefingPlayer, markAsRead]
  );

  const activeArticlesPool = articles;

  // Give legacy id-only bookmarks a snapshot while their article is still loaded.
  useEffect(() => {
    backfillBookmarks(articles);
  }, [articles, bookmarks, backfillBookmarks]);

  // Multi-source convergence map (boosts stories appearing across multiple outlets)
  const multiSourceMap = useMemo(() => {
    return computeMultiSourceConvergence(activeArticlesPool);
  }, [activeArticlesPool]);

  // Audio Queue State (Custom user selection, persisted in localStorage)
  const [audioQueueIds, setAudioQueueIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('clearwind_audio_queue');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) setAudioQueueIds(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleAudioQueue = useCallback((article: NewsItem) => {
    setAudioQueueIds((prev) => {
      let next: string[];
      if (prev.includes(article.id)) {
        next = prev.filter((id) => id !== article.id);
      } else {
        next = [...prev, article.id];
      }
      try {
        localStorage.setItem('clearwind_audio_queue', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearAudioQueue = useCallback(() => {
    setAudioQueueIds([]);
    try {
      localStorage.removeItem('clearwind_audio_queue');
    } catch {
      // ignore
    }
  }, []);

  const selectedQueueArticles = useMemo(() => {
    return audioQueueIds
      .map((id) => activeArticlesPool.find((a) => a.id === id))
      .filter((a): a is NewsItem => Boolean(a));
  }, [audioQueueIds, activeArticlesPool]);

  const [currentPage, setCurrentPage] = useState(1);
  const [, startTransition] = useTransition();
  const isUrlInitialized = useRef(false);
  const lastSyncedQueryRef = useRef<string>('');

  // Back to page 1 only when the reader changes a filter. Filters restored from the URL (first load,
  // Back/Forward) record their key first, so `?page=3` deep links keep their page.
  const lastFilterKeyRef = useRef<string | null>(null);
  const currentFilterKey = filterKey({
    category: selectedCategory,
    origin: selectedOrigin,
    time: timeFilter,
    sort: sortOption,
    hideRead,
    tag: selectedTag,
    query: searchQuery,
  });
  useEffect(() => {
    if (lastFilterKeyRef.current === null || lastFilterKeyRef.current === currentFilterKey) {
      lastFilterKeyRef.current ??= currentFilterKey;
      return;
    }
    lastFilterKeyRef.current = currentFilterKey;
    setCurrentPage(1);
  }, [currentFilterKey]);

  const applyUrlFilters = useCallback(
    (f: FeedFilters) => {
      lastFilterKeyRef.current = filterKey(f);
      setSelectedCategory(f.category);
      setSelectedOrigin(f.origin);
      setTimeFilter(f.time);
      setSortOption(f.sort);
      setHideRead(f.hideRead);
      setSelectedTag(f.tag);
      setSearchQuery(f.query);
      setCurrentPage(f.page);
    },
    [setTimeFilter, setSortOption, setSelectedTag]
  );

  // 1. Initial URL Hydration (Deep Linking on first load)
  useEffect(() => {
    if (typeof window === 'undefined' || isUrlInitialized.current) return;
    isUrlInitialized.current = true;
    lastSyncedQueryRef.current = window.location.search.replace(/^\?/, '');

    const params = new URLSearchParams(window.location.search);

    const artId = params.get('article');
    if (artId) {
      const found = articles.find((a) => a.id === artId);
      if (found) setActiveArticle(found);
      else pendingArticleIdRef.current = artId; // resolved when the full feed arrives
    }

    const filters = readFiltersFromUrl(params);
    applyUrlFilters(filters);
    // Mount-only on purpose: the URL is read once to restore state; afterwards state drives the URL
    // (next effect). Re-running on state changes would overwrite what the reader just chose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const pendingId = pendingArticleIdRef.current;
    if (!pendingId || !isFeedComplete) return;
    pendingArticleIdRef.current = null;
    const found = articles.find((a) => a.id === pendingId);
    if (found) setActiveArticle(found);
  }, [articles, isFeedComplete]);

  // 2. Bidirectional URL Synchronization (State -> URL Query Params)
  useEffect(() => {
    if (!isUrlInitialized.current || typeof window === 'undefined') return;

    const params = new URLSearchParams();

    if (activeArticle) params.set('article', activeArticle.id);
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (selectedOrigin !== 'all') params.set('origin', selectedOrigin);
    if (timeFilter !== DEFAULT_TIME_FILTER) params.set('time', timeFilter);
    if (sortOption !== 'latest') params.set('sort', sortOption);
    if (hideRead) params.set('unread', '1');
    if (selectedTag) params.set('tag', selectedTag);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (currentPage > 1) params.set('page', String(currentPage));

    const queryString = params.toString();

    // Guard: Prevent infinite loop by checking if query already matches what we synced or current URL
    if (queryString === lastSyncedQueryRef.current) return;
    if (areParamsEqual(window.location.search, params)) {
      lastSyncedQueryRef.current = queryString;
      return;
    }

    lastSyncedQueryRef.current = queryString;
    const newRelativePathQuery = queryString
      ? `${window.location.pathname}?${queryString}`
      : window.location.pathname;

    window.history.replaceState(null, '', newRelativePathQuery);
  }, [
    activeArticle,
    selectedCategory,
    selectedOrigin,
    timeFilter,
    sortOption,
    hideRead,
    selectedTag,
    searchQuery,
    currentPage,
  ]);

  // 3. Browser Back / Forward History Navigation (popstate)
  useEffect(() => {
    const handlePopState = () => {
      lastSyncedQueryRef.current = window.location.search.replace(/^\?/, '');
      const params = new URLSearchParams(window.location.search);
      const artId = params.get('article');
      if (artId) {
        const found = activeArticlesPool.find((a) => a.id === artId);
        if (found) setActiveArticle(found);
      } else {
        setActiveArticle(null);
      }
      applyUrlFilters(readFiltersFromUrl(params));
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeArticlesPool, applyUrlFilters]);

  const categories = useMemo(() => {
    const existingSet = new Set<string>();
    activeArticlesPool.forEach((a) => {
      if (a.category) existingSet.add(a.category);
    });
    return (CANONICAL_CATEGORIES as readonly string[]).filter((c) => existingSet.has(c)).concat(
      Array.from(existingSet).filter((c) => !(CANONICAL_CATEGORIES as readonly string[]).includes(c))
    );
  }, [activeArticlesPool]);

  // Available popular tech tags
  const topTags = useMemo(
    () => topTopics(activeArticlesPool.map((a) => a.tags), TOP_TAG_COUNT),
    [activeArticlesPool]
  );

  // Unread count
  const unreadCount = useMemo(() => {
    return activeArticlesPool.filter((a) => !readArticles.includes(a.id)).length;
  }, [activeArticlesPool, readArticles]);

  // Check if any filter is actively applied
  const isFiltered = useMemo(() => {
    return (
      selectedCategory !== 'all' ||
      selectedOrigin !== 'all' ||
      selectedTag !== null ||
      timeFilter !== DEFAULT_TIME_FILTER ||
      hideRead ||
      searchQuery.trim() !== ''
    );
  }, [
    hideRead,
    selectedCategory,
    selectedOrigin,
    selectedTag,
    timeFilter,
    searchQuery,
  ]);

  const handleSelectCategory = useCallback((cat: string) => {
    startTransition(() => {
      setSelectedCategory(cat);
      setCurrentPage(1);
    });
  }, [startTransition]);

  const handleSelectOrigin = useCallback((origin: 'all' | 'vietnam' | 'global') => {
    startTransition(() => {
      setSelectedOrigin(origin);
      setCurrentPage(1);
    });
  }, [startTransition]);

  const handleSelectTag = useCallback((tag: string | null) => {
    startTransition(() => {
      setSelectedTag(tag);
      setCurrentPage(1);
    });
  }, [setSelectedTag, startTransition]);

  const handleResetAllFilters = useCallback(() => {
    startTransition(() => {
      setSelectedCategory('all');
      setSelectedOrigin('all');
      setSelectedTag(null);
      setTimeFilter(DEFAULT_TIME_FILTER);
      setSearchQuery('');
      setSortOption('latest');
      setHideRead(false);
      setCurrentPage(1);
    });
    focusFeed(); // the reset button unmounts; keep keyboard focus in a sensible place
  }, [setSelectedTag, setTimeFilter, setSortOption, startTransition]);

  // Filter & Sort Pipeline
  // The briefing appears only in the default view; its stories are then left out of the feed below.
  const showBriefing =
    sortOption === 'latest' &&
    selectedCategory === 'all' &&
    selectedOrigin === 'all' &&
    !searchQuery &&
    !selectedTag &&
    !hideRead &&
    timeFilter === DEFAULT_TIME_FILTER;
  const briefingIds = useMemo(
    () => new Set(showBriefing ? briefingArticles.map((a) => a.id) : []),
    [showBriefing, briefingArticles]
  );

  const filteredArticles = useMemo(() => {
    let result = activeArticlesPool.filter((article) => {
      if (briefingIds.has(article.id)) return false;
      // Topic chip: matches tags and known technology names in the title
      if (selectedTag && !matchTechnologyTag(selectedTag, article)) {
        return false;
      }

      if (selectedOrigin !== 'all' && article.sourceOrigin !== selectedOrigin) {
        return false;
      }

      if (selectedCategory !== 'all' && article.category !== selectedCategory) {
        return false;
      }

      if (hideRead && isRead(article.id) && article.id !== activeArticle?.id) {
        return false;
      }

      // Time range does not apply while searching, so older matches still show up
      if (!searchQuery.trim()) {
        if (!isArticleInTimeRange(article.publishedAt, timeFilter)) {
          return false;
        }
      }

      // 2. Search query filter (with Vietnamese diacritic-insensitive matching)
      if (searchQuery.trim()) {
        const isMatch = matchSearchQuery(
          searchQuery,
          article.title_vi,
          article.title_en,
          article.originalTitle,
          article.summary_vi,
          article.summary_en,
          article.tags,
          article.sourceName,
          article.authorName,
          article.category
        );
        if (!isMatch) return false;
      }

      return true;
    });

    // Apply Sorting Priority with Multi-Source Convergence Boost
    if (sortOption === 'trending') {
      result = [...result].sort((a, b) => {
        const scoreA = getEffectiveHotScore(a, multiSourceMap.get(a.id));
        const scoreB = getEffectiveHotScore(b, multiSourceMap.get(b.id));
        return scoreB - scoreA;
      });
    } else if (sortOption === 'forYou') {
      const recs = getPersonalizedRecommendations(result, result.length);
      result = [...recs]
        .sort((a, b) => {
          const infoA = multiSourceMap.get(a.article.id);
          const infoB = multiSourceMap.get(b.article.id);
          const boostA = infoA && infoA.sourcesCount >= 2 ? 0.25 * (infoA.sourcesCount - 1) : 0;
          const boostB = infoB && infoB.sourcesCount >= 2 ? 0.25 * (infoB.sourcesCount - 1) : 0;
          return (b.score + boostB) - (a.score + boostA);
        })
        .map((r) => r.article);
    } else {
      result = [...result].sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    }

    return result;
  }, [
    activeArticlesPool,
    briefingIds,
    activeArticle,
    multiSourceMap,
    selectedOrigin,
    selectedCategory,
    searchQuery,
    selectedTag,
    sortOption,
    hideRead,
    timeFilter,
    isRead,
  ]);

  // Pagination Calculations
  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / PAGE_SIZE));

  // Keep the page in range when the list shrinks (e.g. reading the last unread item).
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const endIndex = startIndex + PAGE_SIZE;
  const paginatedArticles = useMemo(() => {
    return filteredArticles.slice(startIndex, endIndex);
  }, [filteredArticles, startIndex, endIndex]);

  // Continuous Reader Navigation Pool (Modal Next/Prev)
  const activeNavList = useMemo(() => {
    if (!activeArticle) return filteredArticles;
    const inFiltered = filteredArticles.some((a) => a.id === activeArticle.id);
    return inFiltered ? filteredArticles : activeArticlesPool;
  }, [activeArticle, filteredArticles, activeArticlesPool]);

  const activeArticleIndex = useMemo(() => {
    if (!activeArticle) return -1;
    return activeNavList.findIndex((a) => a.id === activeArticle.id);
  }, [activeArticle, activeNavList]);

  const handleNextArticle = useCallback(() => {
    if (activeArticleIndex >= 0 && activeArticleIndex < activeNavList.length - 1) {
      handleOpenArticle(activeNavList[activeArticleIndex + 1], autoPlayAudio);
    }
  }, [activeArticleIndex, activeNavList, handleOpenArticle, autoPlayAudio]);

  const handlePrevArticle = useCallback(() => {
    if (activeArticleIndex > 0) {
      handleOpenArticle(activeNavList[activeArticleIndex - 1], autoPlayAudio);
    }
  }, [activeArticleIndex, activeNavList, handleOpenArticle, autoPlayAudio]);

  const handlePageChange = useCallback((page: number) => {
    if (page < 1 || page > totalPages) return;
    startTransition(() => {
      setCurrentPage(page);
    });
    const feedElement = document.getElementById('news-feed-container');
    if (feedElement) {
      feedElement.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    }
  }, [totalPages, startTransition]);

  const handlePlayFilteredList = useCallback(() => {
    if (filteredArticles.length === 0) return;
    const count = Math.min(filteredArticles.length, 30);
    const playList = filteredArticles.slice(0, count);
    briefingPlayer.playCustomList(playList, t.filteredPlaylist);
    setIsBriefingOpen(true);
  }, [filteredArticles, briefingPlayer, t.filteredPlaylist]);

  const handlePlaySelectedQueue = useCallback(() => {
    if (selectedQueueArticles.length === 0) return;
    briefingPlayer.playCustomList(selectedQueueArticles, t.customPlaylist);
    setIsBriefingOpen(true);
  }, [selectedQueueArticles, briefingPlayer, t.customPlaylist]);

  // Reset card focus when changing page, filter or search
  useEffect(() => {
    setFocusedCardIndex(-1);
  }, [currentPage, currentFilterKey]);

  // Smooth scroll focused card into view
  useEffect(() => {
    if (focusedCardIndex >= 0 && paginatedArticles[focusedCardIndex]) {
      const el = document.getElementById(`article-card-${paginatedArticles[focusedCardIndex].id}`);
      if (el) {
        el.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' });
      }
    }
  }, [focusedCardIndex, paginatedArticles]);

  // Keyboard shortcuts for the feed (j/k move, Enter opens, b saves, ? shows the list)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement)?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(targetTag)) return;
      // Leave browser/OS shortcuts (Ctrl+K, Cmd+L, …) alone.
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // Space/Enter on a focused button or link must activate that control, not a feed shortcut.
      if ((e.key === ' ' || e.key === 'Enter') && (e.target as HTMLElement)?.closest?.('button,a,[contenteditable]')) return;

      // If Escape is pressed, dismiss dialogs or clear focus
      // Dialogs with their own keyboard handling (search, reader, player) take over while open.
      if (isSpotlightOpen || (e.target as HTMLElement)?.closest?.('[role="dialog"]')) return;

      // Esc closes the topmost panel. The reader closes itself, and Esc never hides the audio player:
      // hiding it while it plays would leave speech running with no controls.
      if (e.key === 'Escape') {
        if (isShortcutsOpen) {
          setIsShortcutsOpen(false);
        } else if (isBookmarkDrawerOpen) {
          setIsBookmarkDrawerOpen(false);
        } else if (focusedCardIndex !== -1) {
          setFocusedCardIndex(-1);
        }
        return;
      }

      // If activeArticle or shortcuts modal is open, don't trigger feed shortcuts
      if (activeArticle || isShortcutsOpen || isBookmarkDrawerOpen) {
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
      } else if (e.key.toLowerCase() === 'j' || (e.key === 'ArrowDown' && focusedCardIndex >= 0)) {
        e.preventDefault();
        setFocusedCardIndex((prev) => (prev === -1 ? 0 : prev < paginatedArticles.length - 1 ? prev + 1 : prev));
      } else if (e.key.toLowerCase() === 'k' || (e.key === 'ArrowUp' && focusedCardIndex >= 0)) {
        e.preventDefault();
        setFocusedCardIndex((prev) => (prev <= 0 ? 0 : prev - 1));
      } else if (e.key === ' ' && focusedCardIndex >= 0 && paginatedArticles[focusedCardIndex]) {
        // Only with a selected card; otherwise Space keeps scrolling the page.
        e.preventDefault();
        handleOpenArticle(paginatedArticles[focusedCardIndex], true);
      } else if (e.key === 'Enter') {
        if (focusedCardIndex >= 0 && paginatedArticles[focusedCardIndex]) {
          e.preventDefault();
          handleOpenArticle(paginatedArticles[focusedCardIndex], false);
        }
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        if (focusedCardIndex >= 0 && paginatedArticles[focusedCardIndex]) {
          toggleBookmark(paginatedArticles[focusedCardIndex]);
        } else {
          setIsBookmarkDrawerOpen((prev) => !prev);
        }
      } else if (e.key.toLowerCase() === 'o') {
        if (focusedCardIndex >= 0 && paginatedArticles[focusedCardIndex]) {
          e.preventDefault();
          window.open(paginatedArticles[focusedCardIndex].url, '_blank', 'noopener,noreferrer');
        }
      } else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        if (isBriefingOpen && briefingPlayer.isPlaying) {
          briefingPlayer.stop();
          setIsBriefingOpen(false);
        } else {
          setIsBriefingOpen(true);
          briefingPlayer.startBriefing();
        }
      } else if (e.key.toLowerCase() === 'v') {
        e.preventDefault();
        setViewMode(viewMode === 'grid' ? 'compact' : 'grid');
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setLang(lang === 'vi' ? 'en' : 'vi');
      } else if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        toggleTheme();
      } else if (e.key === '[') {
        e.preventDefault();
        handlePageChange(currentPage - 1);
      } else if (e.key === ']') {
        e.preventDefault();
        handlePageChange(currentPage + 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    viewMode,
    lang,
    setViewMode,
    setLang,
    toggleTheme,
    currentPage,
    handlePageChange,
    focusedCardIndex,
    paginatedArticles,
    activeArticle,
    isShortcutsOpen,
    isBookmarkDrawerOpen,
    isBriefingOpen,
    isSpotlightOpen,
    briefingPlayer,
    handleOpenArticle,
    toggleBookmark,
  ]);

  const handleMarkAllRead = () => {
    markAllAsRead(activeArticlesPool.map((a) => a.id));
  };

  // Generate windowed pagination numbers
  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | string)[] = [];
    if (currentPage <= 4) {
      pages.push(1, 2, 3, 4, 5, '...', totalPages);
    } else if (currentPage >= totalPages - 3) {
      pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
    }
    return pages;
  }, [totalPages, currentPage]);

  return (
    <div className="min-h-screen flex flex-col justify-between bg-canvas text-body">
      <div>
        <Navbar
          onOpenSearch={() => setIsSpotlightOpen(true)}
          onOpenBookmarks={() => setIsBookmarkDrawerOpen(true)}
          savedCount={bookmarks.length}
          onOpenBriefing={() => {
            setIsBriefingOpen(true);
            if (!briefingPlayer.isPlaying) {
              briefingPlayer.startBriefing();
            }
          }}
          isBriefingPlaying={briefingPlayer.isPlaying && !briefingPlayer.isPaused}
          onOpenShortcuts={() => setIsShortcutsOpen(true)}
        />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="sr-only">ClearWind — {t.subTagline}</h1>
          {showBriefing && currentPage === 1 && (
              <DailyBriefingWidget
                articles={briefingArticles}
                onSelectArticle={(art) => handleOpenArticle(art, false)}
                onListenArticle={(art) => handleOpenArticle(art, true)}
                briefingPlayer={briefingPlayer}
                onPlay={() => setIsBriefingOpen(true)}
              />
            )}

          <CategoryFilter
            categories={categories}
            selectedCategory={selectedCategory}
            onSelectCategory={handleSelectCategory}
            topTags={topTags}
            selectedTag={selectedTag}
            onSelectTag={handleSelectTag}
          />

          <FeedToolbar
            searchQuery={searchQuery.trim()}
            onClearSearch={() => setSearchQuery('')}
            hideRead={hideRead}
            onToggleHideRead={() => setHideRead((prev) => !prev)}
            selectedOrigin={selectedOrigin}
            onSelectOrigin={handleSelectOrigin}
            resultCount={filteredArticles.length}
            isFiltered={isFiltered}
            onResetFilters={handleResetAllFilters}
            canListen={filteredArticles.length > 0}
            onListen={handlePlayFilteredList}
            queueCount={selectedQueueArticles.length}
            onPlayQueue={handlePlaySelectedQueue}
            onClearQueue={clearAudioQueue}
            unreadCount={unreadCount}
            onMarkAllRead={handleMarkAllRead}
          />

          {/* Feed Content */}
          {paginatedArticles.length > 0 ? (
            viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedArticles.map((article, idx) => (
                  <NewsCard
                    key={article.id}
                    article={article}
                    isFocused={focusedCardIndex === idx}
                    onSelectArticle={(art) => handleOpenArticle(art, false)}
                    onListen={(art) => handleOpenArticle(art, true)}
                    multiSourceInfo={multiSourceMap.get(article.id)}
                    isInAudioQueue={audioQueueIds.includes(article.id)}
                    onToggleAudioQueue={toggleAudioQueue}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {paginatedArticles.map((article, idx) => (
                  <NewsRowCompact
                    key={article.id}
                    article={article}
                    isFocused={focusedCardIndex === idx}
                    onSelectArticle={(art) => handleOpenArticle(art, false)}
                    onListen={(art) => handleOpenArticle(art, true)}
                    multiSourceInfo={multiSourceMap.get(article.id)}
                    isInAudioQueue={audioQueueIds.includes(article.id)}
                    onToggleAudioQueue={toggleAudioQueue}
                  />
                ))}
              </div>
            )
          ) : (
            <div className="rounded-2xl border border-dashed border-line px-4 py-16 text-center">
              <SearchX className="mx-auto mb-3 h-6 w-6 text-faint" aria-hidden="true" />
              <h3 className="mb-1 text-base font-semibold text-body">{t.noResults}</h3>
              <p className="mx-auto mb-4 max-w-sm text-sm text-muted">{t.noResultsHint}</p>
              {isFiltered && (
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line px-3 text-sm text-body hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400"
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  {t.resetFilters}
                </button>
              )}
            </div>
          )}

          {totalPages > 1 && (
            <nav
              aria-label={t.pagination}
              className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-line pt-6 sm:flex-row"
            >
              <p className="text-sm text-muted tabular-nums">
                {startIndex + 1}–{Math.min(endIndex, filteredArticles.length)} / {filteredArticles.length}
              </p>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className={`${pageButton} gap-1 px-3 text-muted hover:text-body hover:bg-surface-hover`}
                  aria-label={t.prevPage}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span className="sm:hidden">{t.prevPage}</span>
                </button>

                <span className="px-3 text-sm text-muted tabular-nums sm:hidden">
                  {currentPage} / {totalPages}
                </span>

                <div className="hidden items-center gap-1 sm:flex">
                  {pageNumbers.map((p, idx) =>
                    p === '...' ? (
                      <span key={`ellipsis-${idx}`} className="px-1.5 text-sm text-faint" aria-hidden="true">
                        …
                      </span>
                    ) : (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handlePageChange(Number(p))}
                        aria-current={currentPage === p ? 'page' : undefined}
                        className={`${pageButton} min-w-[36px] ${
                          currentPage === p ? 'bg-body text-canvas font-semibold' : 'text-muted hover:text-body hover:bg-surface-hover'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className={`${pageButton} gap-1 px-3 text-muted hover:text-body hover:bg-surface-hover`}
                  aria-label={t.nextPage}
                >
                  <span className="sm:hidden">{t.nextPage}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </nav>
          )}
        </main>
      </div>

      <Footer />

      <NewsDetailModal
        article={activeArticle}
        onClose={() => {
          setActiveArticle(null);
          setAutoPlayAudio(false);
        }}
        allArticles={activeArticlesPool}
        onSelectArticle={(art) => handleOpenArticle(art, false)}
        autoPlayAudio={autoPlayAudio}
        currentIndex={activeArticleIndex}
        totalArticles={activeNavList.length}
        hasNext={activeArticleIndex >= 0 && activeArticleIndex < activeNavList.length - 1}
        hasPrev={activeArticleIndex > 0}
        onNext={handleNextArticle}
        onPrev={handlePrevArticle}
      />

      <BookmarkDrawer
        isOpen={isBookmarkDrawerOpen}
        onClose={() => setIsBookmarkDrawerOpen(false)}
        allArticles={activeArticlesPool}
        onSelectArticle={(art) => handleOpenArticle(art, false)}
      />

      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      <SpotlightSearchModal
        isOpen={isSpotlightOpen}
        onClose={() => setIsSpotlightOpen(false)}
        articles={activeArticlesPool}
        onSelectArticle={(art) => handleOpenArticle(art, false)}
        onSearchAll={(query) => {
          setSearchQuery(query);
          setCurrentPage(1);
          focusFeed();
        }}
      />

      <DailyBriefingPlayer
        articles={briefingPlayer.playlistArticles.length > 0 ? briefingPlayer.playlistArticles : briefingArticles}
        player={briefingPlayer}
        isOpen={isBriefingOpen}
        onClose={() => setIsBriefingOpen(false)}
        onOpenArticleDetail={(art) => handleOpenArticle(art, false)}
      />

    </div>
  );
};
