'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NewsItem, getCategoryLabel, formatRelativeTime } from '@/types/news';
import { useBilingual } from './BilingualContext';
import { useDialogFocus } from '@/lib/use_dialog_focus';
import { matchSearchQuery } from '@/lib/search_utils';
import { Search, X, ArrowRight } from 'lucide-react';

interface SpotlightSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  articles: NewsItem[];
  onSelectArticle: (article: NewsItem) => void;
  /** Apply the query to the main feed (shows every match with the usual filters and paging). */
  onSearchAll: (query: string) => void;
}

const MAX_RESULTS = 8;

/** Quick jump: type, arrow to a story, Enter to open. Filtering lives in the feed, not here. */
export const SpotlightSearchModal: React.FC<SpotlightSearchModalProps> = ({
  isOpen,
  onClose,
  articles,
  onSelectArticle,
  onSearchAll,
}) => {
  const { lang, t } = useBilingual();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useDialogFocus(isOpen, panelRef, inputRef);

  const trimmed = query.trim();
  const matches = useMemo(() => {
    if (!trimmed) {
      return [...articles]
        .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
        .slice(0, MAX_RESULTS);
    }
    return articles.filter((a) =>
      matchSearchQuery(trimmed, a.title_vi, a.title_en, a.originalTitle, a.summary_vi, a.summary_en, a.tags, a.sourceName, a.authorName, a.category)
    );
  }, [articles, trimmed]);
  const shown = matches.slice(0, MAX_RESULTS);
  // The last option row is "see all in feed" when there is a query.
  const canSearchAll = trimmed !== '' && matches.length > 0;
  const optionCount = shown.length + (canSearchAll ? 1 : 0);

  useEffect(() => setActiveIndex(0), [trimmed]);
  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen]);
  useEffect(() => {
    document.getElementById(`spotlight-option-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!isOpen) return null;

  const choose = (index: number) => {
    if (index < shown.length) {
      onSelectArticle(shown[index]);
      onClose();
    } else if (canSearchAll) {
      onSearchAll(trimmed);
      onClose();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown' && optionCount > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % optionCount);
    } else if (e.key === 'ArrowUp' && optionCount > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + optionCount) % optionCount);
    } else if (e.key === 'Enter' && e.target === inputRef.current) {
      e.preventDefault();
      choose(activeIndex);
    }
  };

  const optionClass = (index: number) =>
    `flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left ${index === activeIndex ? 'bg-surface-hover' : ''}`;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-4 sm:pt-[12vh]" onKeyDown={onKeyDown}>
      <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60" onClick={onClose} aria-hidden="true" />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.searchPlaceholder}
        className="relative z-10 flex max-h-[80vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl"
      >
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search className="h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            role="combobox"
            aria-expanded={optionCount > 0}
            aria-controls="spotlight-results"
            aria-activedescendant={optionCount > 0 ? `spotlight-option-${activeIndex}` : undefined}
            aria-autocomplete="list"
            className="min-h-[52px] flex-1 bg-transparent text-base text-body placeholder:text-faint focus:outline-none sm:text-sm"
          />
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-muted hover:text-body hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400"
            aria-label={t.close}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="px-4 pb-1 pt-3 text-xs text-faint" aria-live="polite">
          {trimmed ? `${matches.length} ${matches.length === 1 ? t.searchResultOne : t.searchResults}` : t.tabLatest}
        </p>

        <ul id="spotlight-results" role="listbox" className="flex-1 overflow-y-auto px-2 pb-2">
          {shown.map((article, index) => (
            <li
              key={article.id}
              id={`spotlight-option-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(index)}
              className={`${optionClass(index)} cursor-pointer`}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-body">
                  {(lang === 'vi' ? article.title_vi : article.title_en) || article.title_vi}
                </p>
                <p className="truncate text-xs text-faint">
                  {article.sourceName} · {getCategoryLabel(article.category, lang)} · {formatRelativeTime(article.publishedAt, lang)}
                </p>
              </div>
            </li>
          ))}

          {canSearchAll && (
            <li
              id={`spotlight-option-${shown.length}`}
              role="option"
              aria-selected={activeIndex === shown.length}
              onMouseEnter={() => setActiveIndex(shown.length)}
              onClick={() => choose(shown.length)}
              className={`${optionClass(shown.length)} cursor-pointer text-sm text-emerald-700 dark:text-emerald-400`}
            >
              <span className="flex-1">
                {t.searchAllInFeed} “{trimmed}”
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </li>
          )}
        </ul>

        {trimmed && matches.length === 0 && <p className="px-4 pb-4 text-sm text-muted">{t.noResults}</p>}
      </div>
    </div>
  );
};
