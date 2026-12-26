'use client';

import React from 'react';
import { ArrowDownUp, SlidersHorizontal } from 'lucide-react';
import type { SortFilter } from '../lib/filters';
import { useBilingual } from './BilingualContext';
import { iconButton } from './home/styles';

interface FeedToolbarProps {
  sort: SortFilter;
  /** "Best match" only makes sense with a search text. */
  hasQuery: boolean;
  onSortChange: (sort: SortFilter) => void;
  activeFilterCount: number;
  onOpenFilters: () => void;
}

export function useSortLabels(): Record<SortFilter, string> {
  const { t } = useBilingual();
  return { latest: t.tabLatest, discussed: t.homeSortDiscussed, trending: t.tabTrending, relevance: t.homeSortRelevance };
}

/** Right side of the tab bar: order and filters. */
export const FeedToolbar: React.FC<FeedToolbarProps> = ({ sort, hasQuery, onSortChange, activeFilterCount, onOpenFilters }) => {
  const { t } = useBilingual();
  const labels = useSortLabels();
  const options = (Object.keys(labels) as SortFilter[]).filter((value) => value !== 'relevance' || hasQuery || sort === 'relevance');

  return (
    <div className="flex shrink-0 items-center max-lg:-mr-3">
      {/* The native select covers the label, so phones get the system picker and an icon-sized trigger. */}
      <label className={`${iconButton} relative gap-1.5 text-sm focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-accent lg:px-3`}>
        <span className="sr-only">{t.sortBy}</span>
        <ArrowDownUp className={`h-4 w-4 ${sort === 'latest' ? '' : 'text-accent'}`} aria-hidden="true" />
        <span className="hidden lg:inline" aria-hidden="true">{labels[sort]}</span>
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

      <button type="button" onClick={onOpenFilters} className={`${iconButton} gap-1.5 text-sm lg:-mr-3 lg:px-3`} title={t.filters}>
        <SlidersHorizontal className={`h-4 w-4 ${activeFilterCount > 0 ? 'text-accent' : ''}`} aria-hidden="true" />
        <span className="max-lg:sr-only">{t.filters}</span>
        {activeFilterCount > 0 && <span className="text-xs font-semibold text-accent tabular-nums">{activeFilterCount}</span>}
      </button>
    </div>
  );
};
