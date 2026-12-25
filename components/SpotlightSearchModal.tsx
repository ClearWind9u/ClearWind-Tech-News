'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, MessageSquare, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { formatRelativeTime, getCategoryLabel, type NewsItem } from '@/types/news';
import { DEFAULT_FILTERS, countActiveFilters, type FeedFilters, type SortFilter } from '@/lib/filters';
import { highlightRanges } from '@/lib/highlight';
import { orderFeed } from '@/lib/home_feed';
import { RECENT_SEARCHES_KEY, addRecentSearch, parseRecentSearches } from '@/lib/recent_searches';
import { correctQuery, countFacets, filterArticles, prepareSearch } from '@/lib/search_engine';
import { parseQuery } from '@/lib/search_query';
import { computeMultiSourceConvergence, type MultiSourceInfo } from '@/lib/trend_clustering';
import { useDialogFocus } from '@/lib/use_dialog_focus';
import { ActiveFilters } from './ActiveFilters';
import { ArticleMedia } from './ArticleMedia';
import { useBilingual } from './BilingualContext';
import { Highlight } from './Highlight';
import { focusRing, iconButton, primaryButton } from './home/styles';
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
  onSelectArticle: (article: NewsItem) => void;
  /** Opened from the "Filters" button: phones show the filter sheet first instead of the keyboard. */
  startWithFilters?: boolean;
}

interface SpotlightSearchModalProps extends SearchDialogProps {
  isOpen: boolean;
}

const MAX_RESULTS = 20;
/** Stories listed under the search tips before anything is typed. */
const MAX_LATEST = 5;
const NO_CONVERGENCE: Map<string, MultiSourceInfo> = new Map();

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

function SearchDialog({ onClose, articles, filters, onApply, onSelectArticle, startWithFilters = false }: SearchDialogProps) {
  const { lang, t, readArticles, bookmarks } = useBilingual();
  const [draft, setDraft] = useState(filters);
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
    return { isRead: (id: string) => read.has(id), isSaved: (id: string) => saved.has(id) };
  }, [readArticles, bookmarks]);

  const { found, counts, corrected } = useMemo(
    () => ({
      found: filterArticles(articles, draft, ctx),
      counts: countFacets(articles, draft, ctx),
      corrected: correctQuery(articles, draft.query),
    }),
    [articles, draft, ctx]
  );
  const needsConvergence = draft.sort === 'trending' || draft.sort === 'forYou';
  const convergence = useMemo(
    () => (needsConvergence ? computeMultiSourceConvergence(articles) : NO_CONVERGENCE),
    [articles, needsConvergence]
  );
  const results = useMemo(() => orderFeed(found, draft.sort, convergence), [found, draft.sort, convergence]);

  // "nguồn:" on its own is still a question, so the tips stay until the text says something.
  const hasQuery = useMemo(() => parseQuery(draft.query).length > 0, [draft.query]);
  const panelFilters: FeedFilters = { ...draft, query: '' };
  const panelFilterCount = countActiveFilters(panelFilters);
  const isStart = !hasQuery && panelFilterCount === 0;
  const usedQuery = corrected ?? draft.query;

  const shown = results.slice(0, isStart ? MAX_LATEST : MAX_RESULTS);
  const canSeeAll = !isStart && results.length > 1;
  const optionCount = shown.length + (canSeeAll ? 1 : 0);

  useEffect(() => setActiveIndex(0), [draft]);
  useEffect(() => {
    // The first story is already in view; scrolling to it would hide the tips above the list.
    if (activeIndex > 0) document.getElementById(optionId(activeIndex))?.scrollIntoView({ block: 'nearest' });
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
    if (results.length === 0) return;
    rememberQuery();
    onApply({ ...draft, query: hasQuery ? usedQuery.trim() : '' });
    onClose();
  };
  const choose = (index: number) => {
    if (index >= shown.length) {
      if (canSeeAll) apply();
      return;
    }
    rememberQuery();
    // Close first: it returns focus to the search button, then the reader takes it from there.
    onClose();
    onSelectArticle(shown[index]);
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
      options.push([t.searchDropFilters, { ...DEFAULT_FILTERS, query: draft.query, sort: draft.sort }]);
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
    if (e.target !== inputRef.current || e.nativeEvent.isComposing || optionCount === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % optionCount);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + optionCount) % optionCount);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(activeIndex);
    }
  };

  const sortLabels: Record<SortFilter, string> = {
    relevance: t.homeSortRelevance,
    latest: t.tabLatest,
    trending: t.tabTrending,
    discussed: t.homeSortDiscussed,
    forYou: t.tabForYou,
  };
  const sortOptions = (Object.keys(sortLabels) as SortFilter[]).filter((value) => value !== 'relevance' || hasQuery || draft.sort === 'relevance');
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
      <li
        key={article.id}
        id={optionId(index)}
        role="option"
        aria-selected={index === activeIndex}
        onMouseMove={() => index !== activeIndex && setActiveIndex(index)}
        onClick={() => choose(index)}
        className={`group flex cursor-pointer gap-3 rounded-lg p-2 ${index === activeIndex ? 'bg-surface-hover' : ''}`}
      >
        <ArticleMedia src={article.thumbnailUrl} category={article.category} seed={article.id} width={240} className="h-[60px] w-20 rounded-md sm:h-[66px] sm:w-[104px]" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-semibold leading-snug text-body">
            <Highlight text={title} query={usedQuery} />
          </p>
          {excerpt && (
            <p className="mt-0.5 line-clamp-1 text-[13px] text-muted">
              <Highlight text={excerpt} query={usedQuery} />
            </p>
          )}
          <p className="mt-1 truncate text-xs text-faint">
            <span className="font-medium text-muted">
              <Highlight text={article.sourceName} query={usedQuery} />
            </span>
            {' · '}
            {formatRelativeTime(article.publishedAt, lang)}
            {article.commentsCount > 0 && (
              <span className="ml-1.5 inline-flex items-center gap-1 align-bottom">
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                {article.commentsCount}
                <span className="sr-only"> {t.engagementComments}</span>
              </span>
            )}
            {' · '}
            {getCategoryLabel(article.category, lang)}
          </p>
        </div>
      </li>
    );
  };

  const keyHint = 'rounded-[6px] border border-line-strong px-1.5 py-0.5 font-mono text-[11px] text-body';

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center md:px-6 md:pt-[7vh]" onKeyDown={onKeyDown}>
      <div className="fixed inset-0 animate-fade-in bg-slate-900/50 dark:bg-black/70" onClick={onClose} aria-hidden="true" />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-label={t.searchDialogTitle}
        className="panel-in relative z-10 flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden bg-surface focus:outline-none md:h-[min(84vh,780px)] md:rounded-xl md:border md:border-line md:shadow-xl"
      >
        <div className="flex shrink-0 items-center gap-1 border-b border-line pl-4 pr-2 focus-within:border-emerald-600 dark:focus-within:border-emerald-400">
          <Search className="mr-2 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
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
            aria-expanded={optionCount > 0}
            aria-controls="spotlight-results"
            aria-activedescendant={optionCount > 0 ? optionId(activeIndex) : undefined}
            aria-autocomplete="list"
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-body caret-emerald-600 placeholder:text-faint focus:outline-none dark:caret-emerald-400"
          />
          {draft.query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                focusInput();
              }}
              className={`press min-h-[40px] shrink-0 rounded-md px-3 text-[13px] font-medium text-muted hover:bg-surface-hover hover:text-body ${focusRing}`}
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
            className={`w-full shrink-0 overflow-y-auto overscroll-contain px-4 py-4 md:block md:w-[300px] md:border-r md:border-line ${isFilterSheetOpen ? '' : 'hidden'}`}
          >
            <FilterPanel articles={articles} filters={draft} counts={counts} onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))} />
          </aside>

          <div className={`min-w-0 flex-1 flex-col md:flex ${isFilterSheetOpen ? 'hidden' : 'flex'}`}>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {isStart ? (
                <SearchStart
                  recent={recent}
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
                  <div className="px-4 pt-3 sm:px-5">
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

              {results.length > 0 && (
                <div className="flex min-h-[44px] items-center justify-between gap-3 px-4 pt-2 sm:px-5">
                  <h3 className="text-sm font-semibold tabular-nums text-body">{isStart ? t.searchLatest : resultLabel}</h3>
                  {!isStart && (
                    <label className="flex items-center gap-2 text-[13px] text-muted">
                      <span className="max-sm:sr-only">{t.sortBy}</span>
                      <select
                        value={draft.sort}
                        onChange={(e) => {
                          const sort = e.target.value as SortFilter;
                          setDraft((prev) => ({ ...prev, sort }));
                        }}
                        className={`h-10 rounded-md border border-line-strong bg-surface px-2 text-[13px] font-medium text-body ${focusRing}`}
                      >
                        {sortOptions.map((value) => (
                          <option key={value} value={value}>
                            {sortLabels[value]}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              )}
              {corrected && results.length > 0 && (
                <p className="px-4 pb-1 text-[13px] text-amber-800 dark:text-amber-300 sm:px-5">
                  {t.searchCorrected.replace('{typed}', draft.query.trim()).replace('{used}', corrected.trim())}
                </p>
              )}

              <ul id="spotlight-results" role="listbox" aria-label={t.searchResults} className="px-2 pb-2 sm:px-3">
                {shown.map(renderStory)}
                {canSeeAll && (
                  <li
                    id={optionId(shown.length)}
                    role="option"
                    aria-selected={activeIndex === shown.length}
                    onMouseMove={() => activeIndex !== shown.length && setActiveIndex(shown.length)}
                    onClick={() => choose(shown.length)}
                    className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium text-emerald-700 dark:text-emerald-400 ${activeIndex === shown.length ? 'bg-surface-hover' : ''}`}
                  >
                    {t.searchSeeAll.replace('{n}', String(results.length))}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </li>
                )}
              </ul>
              {results.length === 0 && <NoResults waysOut={waysOut()} />}
            </div>
          </div>
        </div>

        <p className="sr-only" role="status">
          {isStart ? '' : resultLabel}
        </p>

        <div className="flex shrink-0 items-center gap-2 border-t border-line px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-4">
          <button
            type="button"
            aria-expanded={isFilterSheetOpen}
            aria-controls="spotlight-filters"
            onClick={() => setIsFilterSheetOpen(!isFilterSheetOpen)}
            className={`press inline-flex min-h-[44px] items-center gap-2 rounded-pill border px-4 text-sm font-medium text-body md:hidden ${focusRing} ${isFilterSheetOpen ? 'border-emerald-600 bg-emerald-500/10 dark:border-emerald-400' : 'border-line-strong'}`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            {t.filters}
            {panelFilterCount > 0 && (
              <span key={panelFilterCount} className="pop min-w-[20px] rounded-full bg-emerald-700 px-1 text-center text-xs font-bold leading-5 tabular-nums text-white">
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
          <p className="hidden items-center gap-1.5 text-xs text-faint md:flex" aria-hidden="true">
            <kbd className={keyHint}>↑</kbd>
            <kbd className={keyHint}>↓</kbd>
            {t.searchKeyMove}
            <kbd className={`${keyHint} ml-2`}>Enter</kbd>
            {t.searchKeyOpen}
            <kbd className={`${keyHint} ml-2`}>Ctrl Enter</kbd>
            {t.searchKeyApply}
          </p>
          <button type="button" onClick={apply} disabled={results.length === 0} className={`${primaryButton} ml-auto tabular-nums disabled:pointer-events-none disabled:opacity-50`}>
            {applyLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/** The one search of the app: type, filter, open a story, or show the whole result in the feed. */
export const SpotlightSearchModal: React.FC<SpotlightSearchModalProps> = ({ isOpen, ...props }) =>
  // Mounted only while open, so every opening starts from the current feed filters.
  isOpen ? <SearchDialog {...props} /> : null;
