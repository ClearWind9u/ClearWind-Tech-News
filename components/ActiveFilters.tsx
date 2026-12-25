'use client';

import React, { useRef } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { DEFAULT_FILTERS, toggleValue, type FeedFilters } from '@/lib/filters';
import { getCategoryLabel } from '@/types/news';
import { useBilingual, type Language } from './BilingualContext';
import { focusRing } from './home/styles';

interface ActiveFiltersProps {
  filters: FeedFilters;
  onChange: (filters: FeedFilters) => void;
  onReset: () => void;
}

function formatDay(day: string, lang: Language): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    day: 'numeric',
    month: lang === 'vi' ? 'numeric' : 'short',
    year: 'numeric',
  });
}

const chip = `press reveal inline-flex min-h-[40px] max-w-full items-center gap-1.5 rounded-pill px-3 text-xs font-medium ${focusRing}`;

/** One removable chip per active choice. Renders nothing when the feed is not narrowed. */
export const ActiveFilters: React.FC<ActiveFiltersProps> = ({ filters, onChange, onReset }) => {
  const { lang, t } = useBilingual();
  const listRef = useRef<HTMLUListElement>(null);

  const chips: Array<{ key: string; label: string; without: Partial<FeedFilters> }> = [];
  const add = (key: string, label: string, without: Partial<FeedFilters>) => chips.push({ key, label, without });

  if (filters.query.trim()) add('query', `“${filters.query.trim()}”`, { query: '' });
  for (const c of filters.categories) add(`category:${c}`, getCategoryLabel(c, lang), { categories: toggleValue(filters.categories, c) });
  for (const s of filters.sources) add(`source:${s}`, s, { sources: toggleValue(filters.sources, s) });
  for (const tag of filters.tags) add(`tag:${tag}`, `#${tag}`, { tags: toggleValue(filters.tags, tag) });
  if (filters.origin !== 'all') add('origin', filters.origin === 'vietnam' ? t.vnOrigins : t.globalOrigins, { origin: 'all' });
  const { from, to } = filters;
  if (from || to) {
    const label = from && to
      ? `${formatDay(from, lang)} – ${formatDay(to, lang)}`
      : from ? `${t.searchFrom} ${formatDay(from, lang)}` : `${t.searchTo} ${formatDay(to!, lang)}`;
    add('dates', label, { from: null, to: null, time: DEFAULT_FILTERS.time });
  } else if (filters.time !== DEFAULT_FILTERS.time) {
    add('time', filters.time === '24h' ? t.time24h : t.time7d, { time: DEFAULT_FILTERS.time });
  }
  if (filters.status !== 'all') {
    add('status', { unread: t.searchUnread, read: t.searchRead, saved: t.searchSaved }[filters.status], { status: 'all' });
  }
  if (filters.length !== 'all') {
    add('length', { short: t.searchShort, medium: t.searchMedium, long: t.searchLong }[filters.length], { length: 'all' });
  }
  if (filters.discussed) add('discussed', t.searchDiscussed, { discussed: false });

  if (chips.length === 0) return null;

  const remove = (index: number) => {
    // The chip disappears; keep keyboard focus on its neighbour.
    const buttons = listRef.current?.querySelectorAll('button');
    (buttons?.[index + 1] ?? buttons?.[index - 1])?.focus();
    onChange({ ...filters, ...chips[index].without });
  };

  return (
    <ul ref={listRef} aria-label={t.searchActiveFilters} className="flex flex-wrap items-center gap-2">
      {chips.map(({ key, label }, index) => (
        <li key={key} className="max-w-full">
          <button
            type="button"
            onClick={() => remove(index)}
            aria-label={`${t.searchRemoveFilter}: ${label}`}
            className={`${chip} group bg-emerald-500/10 text-emerald-800 hover:bg-emerald-500/20 dark:text-emerald-300`}
          >
            <span className="truncate">{label}</span>
            <X className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:rotate-90" aria-hidden="true" />
          </button>
        </li>
      ))}
      {chips.length > 1 && (
        <li>
          <button type="button" onClick={onReset} className={`${chip} text-muted hover:bg-surface-hover hover:text-body`}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {t.resetFilters}
          </button>
        </li>
      )}
    </ul>
  );
};
