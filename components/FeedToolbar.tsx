'use client';

import React from 'react';
import { ArrowDownUp, ChevronDown, LayoutGrid, List, SlidersHorizontal } from 'lucide-react';
import { useBilingual } from './BilingualContext';
import { iconButton } from './home/styles';
import type { SortFilter } from '../lib/filters';

interface FeedToolbarProps {
  sort: SortFilter;
  /** "Best match" only makes sense with a search text. */
  hasQuery: boolean;
  onSortChange: (sort: SortFilter) => void;
  activeFilterCount: number;
  onOpenFilters: () => void;
}

export const ViewToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { t, viewMode, setViewMode } = useBilingual();
  const isGrid = viewMode === 'grid';
  const label = isGrid ? t.compactView : t.gridView;
  const Icon = isGrid ? List : LayoutGrid;
  return (
    <button type="button" onClick={() => setViewMode(isGrid ? 'compact' : 'grid')} className={`${iconButton} ${className}`} aria-label={label} title={`${label} (V)`}>
      <Icon key={viewMode} className="pop h-[18px] w-[18px]" aria-hidden="true" />
    </button>
  );
};

/** Right side of the control bar: order, filters, layout. */
export const FeedToolbar: React.FC<FeedToolbarProps> = ({ sort, hasQuery, onSortChange, activeFilterCount, onOpenFilters }) => {
  const { t } = useBilingual();
  const labels: Record<SortFilter, string> = {
    latest: t.tabLatest,
    trending: t.tabTrending,
    discussed: t.homeSortDiscussed,
    forYou: t.tabForYou,
    relevance: t.homeSortRelevance,
  };
  const options = (Object.keys(labels) as SortFilter[]).filter((value) => value !== 'relevance' || hasQuery || sort === 'relevance');

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      {/* The native select covers the label, so phones get the system picker and an icon-sized trigger. */}
      <label className="press relative inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-md text-sm font-medium text-muted focus-within:outline focus-within:outline-2 focus-within:outline-emerald-600 hover:bg-surface-hover hover:text-body dark:focus-within:outline-emerald-400 lg:px-3">
        <span className="sr-only">{t.sortBy}</span>
        <ArrowDownUp className={`h-[18px] w-[18px] lg:h-4 lg:w-4 ${sort !== 'latest' ? 'text-emerald-700 dark:text-emerald-400' : ''}`} aria-hidden="true" />
        <span className="hidden lg:inline" aria-hidden="true">{labels[sort]}</span>
        <ChevronDown className="hidden h-3.5 w-3.5 lg:block" aria-hidden="true" />
        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as SortFilter)}
          title={`${t.sortBy}: ${labels[sort]}`}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-surface text-body opacity-0"
        >
          {options.map((value) => (
            <option key={value} value={value}>
              {labels[value]}
            </option>
          ))}
        </select>
      </label>

      <button type="button" onClick={onOpenFilters} className={`${iconButton} relative gap-1.5 text-sm font-medium lg:px-3`} title={t.filters}>
        <SlidersHorizontal className="h-[18px] w-[18px] lg:h-4 lg:w-4" aria-hidden="true" />
        <span className="max-lg:sr-only">{t.filters}</span>
        {activeFilterCount > 0 && (
          <span key={activeFilterCount} className="pop min-w-[18px] rounded-full bg-emerald-700 px-1 text-center text-[11px] font-bold leading-[18px] text-white tabular-nums max-lg:absolute max-lg:right-0 max-lg:top-0">
            {activeFilterCount}
          </span>
        )}
      </button>

      <ViewToggle className="max-sm:hidden" />
    </div>
  );
};
