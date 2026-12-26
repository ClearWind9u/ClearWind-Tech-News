'use client';

import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { formatRelativeTime, getCategoryLabel, type NewsItem } from '@/types/news';
import { DEFAULT_FILTERS, countActiveFilters, type FeedFilters, type SortFilter } from '@/lib/filters';
import { highlightRanges } from '@/lib/highlight';
import { orderFeed } from '@/lib/home_feed';
import { RECENT_SEARCHES_KEY, addRecentSearch, parseRecentSearches } from '@/lib/recent_searches';
import { correctQuery, countFacets, filterArticles, prepareSearch } from '@/lib/search_engine';
import { parseQuery } from '@/lib/search_query';
import { topTopics } from '@/lib/topics';
import type { MultiSourceInfo } from '@/lib/trend_clustering';
import { useDialogFocus } from '@/lib/use_dialog_focus';
import { ActiveFilters } from './ActiveFilters';
import { useBilingual } from './BilingualContext';
import { Highlight } from './Highlight';
import { FeedNotice, type FeedStatus } from './home/FeedNotice';
import { focusRing, iconButton, primaryButton } from './home/styles';
import { backdrop } from './reader/styles';
import { FilterPanel } from './search/FilterPanel';
import { NoResults, type WayOut } from './search/NoResults';
import { SearchStart } from './search/SearchStart';

interface SearchDialogProps {
  onClose: () => void;
  articles: NewsItem[];
  /** Filters of the feed; the dialog edits a copy until the reader applies it. */
  filters: FeedFilters;
  /** Shows the chosen filters in the main feed. */
  onApply: (filters: FeedFilters) => void;
  /** Stories covered by several outlets; needed to order by "trending". */
  convergence: Map<string, MultiSourceInfo>;
  status: FeedStatus;
  onRetry: () => void;
  /** Opened from the "Filters" button: phones show the filter sheet first instead of the keyboard. */
  startWithFilters?: boolean;
}

interface SpotlightSearchModalProps extends SearchDialogProps {
  isOpen: boolean;
}

const MAX_RESULTS = 20;
const POPULAR_TOPICS = 8;

/** Tailwind `md`: filters and results side by side. */
const TWO_PANES = '(min-width: 768px)';

function loadRecent(): string[] {
  try {
    return parseRecentSearches(localStorage.getItem(RECENT_SEARCHES_KEY));
  } catch {
    return []; // storage blocked
  }
}

const optionId = (index: number) => `spotlight-option-${index}`;

function SearchDialog({ onClose, articles, filters, onApply, convergence, status, onRetry, startWithFilters = false }: SearchDialogProps) {
  const { lang, t, readArticles, bookmarks, follows: { mutedSources } } = useBilingual();
  const [draft, setDraft] = useState(filters);
  /** What everything below the input shows: a keystroke is painted first, the search follows. */
  const searched = useDeferredValue(draft);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(() => startWithFilters && !window.matchMedia(TWO_PANES).matches);
  const [recent, setRecent] = useState(loadRecent);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [initialFocusRef] = useState(isFilterSheetOpen ? panelRef : inputRef);
  useDialogFocus(true, panelRef, initialFocusRef);

  useEffect(() => prepareSearch(articles), [articles]);

  const ctx = useMemo(() => {
    const read = new Set(readArticles);
    const saved = new Set(bookmarks);
    return { isRead: (id: string) => read.has(id), isSaved: (id: string) => saved.has(id), mutedSources };
  }, [readArticles, bookmarks, mutedSources]);

  const { found, counts, corrected } = useMemo(
    () => ({
      found: filterArticles(articles, searched, ctx),
      counts: countFacets(articles, searched, ctx),
      corrected: correctQuery(articles, searched.query),
    }),
    [articles, searched, ctx]
  );
  const results = useMemo(() => orderFeed(found, searched.sort, convergence), [found, searched.sort, convergence]);
  const popularTopics = useMemo(() => topTopics(articles.map((a) => a.tags), POPULAR_TOPICS).map(({ tag }) => tag), [articles]);

  // "nguồn:" on its own is still a question, so the tips stay until the text says something.
  const hasQuery = useMemo(() => parseQuery(searched.query).length > 0, [searched.query]);
  const panelFilters: FeedFilters = { ...searched, query: '' };
  const panelFilterCount = countActiveFilters(panelFilters);
  const isStart = !hasQuery && panelFilterCount === 0;
  const usedQuery = corrected ?? searched.query;

  const shown = isStart ? [] : results.slice(0, MAX_RESULTS);
  /** Nothing chosen here and nothing to undo in the feed: the button would do nothing. */
  const canApply = !isStart || countActiveFilters(filters) > 0;

  useEffect(() => setActiveIndex(0), [searched]);
  useEffect(() => {
    document.getElementById(optionId(activeIndex))?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const focusInput = () => inputRef.current?.focus();

  const setQuery = (query: string) =>
    setDraft((prev) => {
      // Words are ranked by match unless the reader already chose an order.
      const isSearching = parseQuery(query).some((clause) => clause.some((term) => term.match.field === 'text'));
      let sort = prev.sort;
      if (isSearching && !prev.query.trim() && sort === 'latest') sort = 'relevance';
      if (!query.trim() && sort === 'relevance') sort = 'latest';
      return { ...prev, query, sort };
    });

  const saveRecent = (next: string[]) => {
    setRecent(next);
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    } catch {
      // Storage full or blocked: the search itself still works.
    }
  };
  const rememberQuery = () => {
    if (hasQuery) saveRecent(addRecentSearch(recent, usedQuery));
  };

  const apply = () => {
    if (results.length === 0 || !canApply) return;
    rememberQuery();
    onApply({ ...searched, query: hasQuery ? usedQuery.trim() : '' });
    onClose();
  };
  const openResult = (e: React.MouseEvent) => {
    rememberQuery();
    if (!(e.ctrlKey || e.metaKey || e.shiftKey)) onClose(); // a new tab leaves the results in place
  };

  /** Replaces the choices and keeps focus in the dialog when the clicked button disappears. */
  const setAndFocus = (next: FeedFilters) => {
    setDraft(next);
    focusInput();
  };
  const resetPanel = () => setAndFocus({ ...DEFAULT_FILTERS, query: draft.query, sort: draft.sort });

  const waysOut = (): WayOut[] => {
    const options: Array<[string, FeedFilters]> = [];
    if (hasQuery && panelFilterCount > 0) {
      options.push([t.searchDropFilters, { ...DEFAULT_FILTERS, query: searched.query, sort: searched.sort }]);
      options.push([t.searchDropQuery, { ...panelFilters, sort: 'latest' }]);
    }
    options.push([t.searchDropAll, DEFAULT_FILTERS]);
    return options
      .map(([label, next]) => ({ label, count: filterArticles(articles, next, ctx).length, onClick: () => setAndFocus(next) }))
      .filter((option) => option.count > 0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (isFilterSheetOpen) setIsFilterSheetOpen(false);
      else onClose();
      return;
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      apply();
      return;
    }
    // Arrows and Enter belong to the list only while typing; elsewhere they drive the focused control.
    // Enter that confirms Vietnamese IME text must not open a story.
    if (e.target !== inputRef.current || e.nativeEvent.isComposing || shown.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % shown.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + shown.length) % shown.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById(optionId(activeIndex))?.click();
    }
  };

  const sortLabels: Record<SortFilter, string> = {
    relevance: t.homeSortRelevance,
    latest: t.tabLatest,
    trending: t.tabTrending,
    discussed: t.homeSortDiscussed,
  };
  const sortOptions = (Object.keys(sortLabels) as SortFilter[]).filter((value) => value !== 'relevance' || hasQuery || searched.sort === 'relevance');
  const resultLabel = `${results.length} ${results.length === 1 ? t.searchResultOne : t.searchResults}`;
  const applyLabel =
    results.length === 0 ? t.searchShowNone
    : results.length === 1 ? t.searchShowInFeedOne
    : t.searchShowInFeed.replace('{n}', String(results.length));

  const renderStory = (article: NewsItem, index: number) => {
    const title = (lang === 'vi' ? article.title_vi : article.title_en) || article.title_vi;
    const points = lang === 'vi' ? article.summary_vi : article.summary_en;
    // Show the point that explains the match, not always the first one.
    const excerpt = hasQuery ? points.find((point) => highlightRanges(point, usedQuery).length > 0) : undefined;
    return (
      <Link
        key={article.id}
        id={optionId(index)}
        href={`/article/${article.id}`}
        prefetch={false}
        role="option"
        aria-selected={index === activeIndex}
        tabIndex={-1}
        onMouseMove={() => index !== activeIndex && setActiveIndex(index)}
        onClick={openResult}
        className={`block border-b border-line px-4 py-3 last:border-b-0 focus:outline-none sm:px-6 ${index === activeIndex ? 'bg-surface-hover' : ''}`}
      >
        <span className="line-clamp-2 text-sm font-semibold text-body">
          <Highlight text={title} query={usedQuery} />
        </span>
        {excerpt && (
          <span className="mt-1 line-clamp-1 text-xs text-muted">
            <Highlight text={excerpt} query={usedQuery} />
          </span>
        )}
        <span className="mt-1 block truncate text-xs text-muted">
          <Highlight text={article.sourceName} query={usedQuery} />
          {` · ${formatRelativeTime(article.publishedAt, lang)} · ${getCategoryLabel(article.category, lang)}`}
        </span>
      </Link>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center md:px-6 md:pt-[7vh]" onKeyDown={onKeyDown}>
      <div className={backdrop} onClick={onClose} aria-hidden="true" />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-label={t.searchDialogTitle}
        className="panel-in relative z-10 flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden bg-surface focus:outline-none md:h-[min(84vh,780px)] md:rounded-lg md:border md:border-line md:shadow-xl"
      >
        <div className="flex shrink-0 items-center gap-1 border-b border-line pl-4 pr-1 focus-within:border-accent sm:pl-6 sm:pr-3">
          <Search className="mr-2 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={draft.query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFilterSheetOpen(false)}
            placeholder={t.searchPlaceholder}
            role="combobox"
            aria-label={t.searchPlaceholder}
            aria-expanded={shown.length > 0}
            aria-controls="spotlight-results"
            aria-activedescendant={shown.length > 0 ? optionId(activeIndex) : undefined}
            aria-autocomplete="list"
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-body placeholder:text-faint focus:outline-none"
          />
          {draft.query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                focusInput();
              }}
              className={`press min-h-[44px] shrink-0 rounded px-3 text-xs text-muted hover:text-body ${focusRing}`}
            >
              {t.clearSearch}
            </button>
          )}
          <button type="button" onClick={onClose} className={iconButton} aria-label={t.close} title={`${t.close} (Esc)`}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          <aside
            id="spotlight-filters"
            aria-label={t.filters}
            className={`w-full shrink-0 overflow-y-auto overscroll-contain px-4 py-5 md:block md:w-[300px] md:px-6 md:border-r md:border-line ${isFilterSheetOpen ? '' : 'hidden'}`}
          >
            <FilterPanel articles={articles} filters={draft} counts={counts} onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))} />
          </aside>

          <div className={`min-w-0 flex-1 flex-col md:flex ${isFilterSheetOpen ? 'hidden' : 'flex'}`}>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <FeedNotice status={status} onRetry={onRetry} />
              {isStart ? (
                <SearchStart
                  recent={recent}
                  topics={popularTopics}
                  onPickTopic={(tag) => setAndFocus({ ...draft, tags: [tag] })}
                  onPickRecent={(query) => {
                    setQuery(query);
                    focusInput();
                  }}
                  onClearRecent={() => {
                    saveRecent([]);
                    focusInput();
                  }}
                  onInsert={(text) => {
                    setQuery(draft.query.trim() ? `${draft.query.trimEnd()} ${text}` : text);
                    focusInput();
                  }}
                />
              ) : (
                panelFilterCount > 0 && (
                  <div className="px-4 pt-3 sm:px-6">
                    <ActiveFilters
                      filters={panelFilters}
                      onChange={(next) => {
                        const merged = { ...next, query: draft.query };
                        if (countActiveFilters(next) === 0) setAndFocus(merged);
                        else setDraft(merged);
                      }}
                      onReset={resetPanel}
                    />
                  </div>
                )
              )}

              {shown.length > 0 && (
                <div className="flex min-h-[52px] items-center justify-between gap-3 border-b border-line px-4 sm:px-6">
                  <h3 className="text-sm font-semibold tabular-nums text-body">{resultLabel}</h3>
                  <label className="flex items-center gap-2 text-xs text-muted">
                    <span className="max-sm:sr-only">{t.sortBy}</span>
                    <select
                      value={draft.sort}
                      onChange={(e) => {
                        const sort = e.target.value as SortFilter;
                        setDraft((prev) => ({ ...prev, sort }));
                      }}
                      className={`h-11 rounded border border-line-strong bg-surface px-2 text-xs text-body ${focusRing}`}
                    >
                      {sortOptions.map((value) => (
                        <option key={value} value={value}>
                          {sortLabels[value]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
              {corrected && shown.length > 0 && (
                <p className="border-b border-line px-4 py-2 text-xs text-body sm:px-6">
                  {t.searchCorrected.replace('{typed}', searched.query.trim()).replace('{used}', corrected.trim())}
                </p>
              )}

              <div id="spotlight-results" role="listbox" aria-label={t.searchResults} hidden={shown.length === 0}>
                {shown.map(renderStory)}
              </div>
              {!isStart && results.length === 0 && status === 'ready' && <NoResults waysOut={waysOut()} />}
            </div>
          </div>
        </div>

        <p className="sr-only" role="status">
          {isStart || status !== 'ready' ? '' : resultLabel}
        </p>

        <div className={`flex shrink-0 items-center gap-2 border-t border-line px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-6 ${canApply ? '' : 'md:hidden'}`}>
          <button
            type="button"
            aria-expanded={isFilterSheetOpen}
            aria-controls="spotlight-filters"
            onClick={() => setIsFilterSheetOpen(!isFilterSheetOpen)}
            className={`press inline-flex min-h-[44px] items-center gap-2 rounded border px-4 text-sm font-semibold text-body md:hidden ${focusRing} ${isFilterSheetOpen ? 'border-accent' : 'border-line-strong'}`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            {t.filters}
            {panelFilterCount > 0 && (
              <span className="min-w-[20px] rounded-pill bg-emerald-700 px-1.5 text-center text-xs tabular-nums text-white">
                {panelFilterCount}
              </span>
            )}
          </button>
          {/* The chips above the results have their own reset; the phone filter sheet hides them. */}
          {isFilterSheetOpen && panelFilterCount > 0 && (
            <button type="button" onClick={resetPanel} className={`${iconButton} md:hidden`} aria-label={t.resetFilters} title={t.resetFilters}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {canApply && (results.length > 0 || status === 'ready') && (
            <button type="button" onClick={apply} disabled={results.length === 0} title="Ctrl Enter" className={`${primaryButton} ml-auto tabular-nums disabled:pointer-events-none disabled:opacity-50`}>
              {applyLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** The one search of the app: type, filter, open a story, or show the whole result in the feed. */
export const SpotlightSearchModal: React.FC<SpotlightSearchModalProps> = ({ isOpen, ...props }) =>
  // Mounted only while open, so every opening starts from the current feed filters.
  isOpen ? <SearchDialog {...props} /> : null;
