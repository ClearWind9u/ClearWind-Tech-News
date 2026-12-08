'use client';

import React from 'react';
import { TIME_FILTER_OPTIONS, TimeFilterOption } from '../types/news';
import { useBilingual, SortOption } from './BilingualContext';
import { CheckCheck, Headphones, LayoutGrid, List, ListMusic, RotateCcw, Trash2, X } from 'lucide-react';

export type OriginOption = 'all' | 'vietnam' | 'global';

interface FeedToolbarProps {
  searchQuery: string;
  onClearSearch: () => void;
  hideRead: boolean;
  onToggleHideRead: () => void;
  selectedOrigin: OriginOption;
  onSelectOrigin: (origin: OriginOption) => void;
  resultCount: number;
  isFiltered: boolean;
  onResetFilters: () => void;
  canListen: boolean;
  onListen: () => void;
  queueCount: number;
  onPlayQueue: () => void;
  onClearQueue: () => void;
  unreadCount: number;
  onMarkAllRead: () => void;
}

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400';
const iconButton = `inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-muted hover:text-body hover:bg-surface-hover ${focusRing}`;
const selectClass = `min-h-[36px] rounded-lg border border-line bg-surface px-2.5 text-sm text-body ${focusRing}`;

/** One place for "how is the feed ordered and narrowed": sort, source, time, unread. */
export const FeedToolbar: React.FC<FeedToolbarProps> = ({
  searchQuery,
  onClearSearch,
  hideRead,
  onToggleHideRead,
  selectedOrigin,
  onSelectOrigin,
  resultCount,
  isFiltered,
  onResetFilters,
  canListen,
  onListen,
  queueCount,
  onPlayQueue,
  onClearQueue,
  unreadCount,
  onMarkAllRead,
}) => {
  const { t, sortOption, setSortOption, timeFilter, setTimeFilter, viewMode, setViewMode } = useBilingual();

  const sortOptions: Array<{ value: SortOption; label: string }> = [
    { value: 'latest', label: t.tabLatest },
    { value: 'trending', label: t.tabTrending },
    { value: 'forYou', label: t.tabForYou },
  ];
  const timeLabels: Record<TimeFilterOption, string> = { all: t.timeAll, '24h': t.time24h, '7d': t.time7d };

  return (
    <div id="news-feed-container" tabIndex={-1} aria-label={t.sortBy} className="mb-5 focus:outline-none space-y-3 border-b border-line pb-3 scroll-mt-20">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-line p-0.5" role="group" aria-label={t.sortBy}>
          {sortOptions.map((option) => {
            const isActive = sortOption === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSortOption(option.value)}
                className={`min-h-[36px] rounded-md px-3 text-sm transition-colors ${focusRing} ${
                  isActive ? 'bg-body text-canvas font-semibold' : 'text-muted hover:text-body'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="ml-auto flex items-center gap-0.5">
          {canListen && (
            <button type="button" onClick={onListen} className={`${iconButton} gap-1.5 sm:px-2.5`} aria-label={t.playFilteredList} title={t.playFilteredList}>
              <Headphones className="h-4 w-4" aria-hidden="true" />
              <span className="hidden text-sm lg:inline">{t.playFilteredList}</span>
            </button>
          )}
          {queueCount > 0 && (
            <>
              <button type="button" onClick={onPlayQueue} className={`${iconButton} gap-1.5 px-2.5`} title={t.playSelectedQueue}>
                <ListMusic className="h-4 w-4" aria-hidden="true" />
                <span className="text-sm tabular-nums">
                  <span className="sr-only">{t.playSelectedQueue} </span>
                  {queueCount}
                </span>
              </button>
              <button type="button" onClick={onClearQueue} className={iconButton} aria-label={t.clearAudioQueue} title={t.clearAudioQueue}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          )}
          {unreadCount > 0 && (
            <button type="button" onClick={onMarkAllRead} className={iconButton} aria-label={t.markAllRead} title={t.markAllRead}>
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'grid' ? 'compact' : 'grid')}
            className={iconButton}
            aria-label={viewMode === 'grid' ? t.compactView : t.gridView}
            title={viewMode === 'grid' ? t.compactView : t.gridView}
          >
            {viewMode === 'grid' ? <List className="h-4 w-4" aria-hidden="true" /> : <LayoutGrid className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        {searchQuery && (
          <span className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-emerald-500/10 pl-3 pr-1 text-emerald-800 dark:text-emerald-300">
            {t.searchFor} “{searchQuery}”
            <button type="button" onClick={onClearSearch} className={`${iconButton} min-h-[32px] min-w-[32px]`} aria-label={t.clearSearch} title={t.clearSearch}>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </span>
        )}
        <label>
          <span className="sr-only">{t.sourceOrigin}</span>
          <select value={selectedOrigin} onChange={(e) => onSelectOrigin(e.target.value as OriginOption)} className={selectClass}>
            <option value="all">{t.allOrigins}</option>
            <option value="vietnam">{t.vnOrigins}</option>
            <option value="global">{t.globalOrigins}</option>
          </select>
        </label>
        <label>
          <span className="sr-only">{t.timeHorizon}</span>
          <select value={timeFilter} onChange={(e) => setTimeFilter(e.target.value as TimeFilterOption)} className={selectClass}>
            {TIME_FILTER_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {timeLabels[option]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-pressed={hideRead}
          onClick={onToggleHideRead}
          className={`min-h-[36px] rounded-lg border px-3 transition-colors ${focusRing} ${
            hideRead ? 'border-transparent bg-body text-canvas font-semibold' : 'border-line text-muted hover:text-body'
          }`}
        >
          {t.tabUnread}
        </button>

        <span className="ml-auto text-faint tabular-nums">
          {resultCount} {resultCount === 1 ? t.articleCountOne : t.articlesCount}
        </span>
        {isFiltered && (
          <button type="button" onClick={onResetFilters} className={`${iconButton} gap-1.5 px-2`}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {t.resetFilters}
          </button>
        )}
      </div>
    </div>
  );
};
