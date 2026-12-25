'use client';

import React, { useMemo, useState } from 'react';
import { Check, MessagesSquare } from 'lucide-react';
import { CANONICAL_CATEGORIES, getCategoryLabel, type NewsItem } from '@/types/news';
import { toggleValue, type FeedFilters } from '@/lib/filters';
import type { FacetCounts } from '@/lib/search_engine';
import { getCategoryVisual } from '@/lib/category_visuals';
import { topTopics } from '@/lib/topics';
import { useBilingual } from '../BilingualContext';
import { focusRing } from '../home/styles';

interface FilterPanelProps {
  articles: readonly NewsItem[];
  filters: FeedFilters;
  counts: FacetCounts;
  onChange: (patch: Partial<FeedFilters>) => void;
}

const VISIBLE_OPTIONS = 8;
const MAX_TOPICS = 32;

/** 40px for fingers, a little tighter where the pointer is a mouse. */
const optionSize = 'min-h-[40px] [@media(pointer:fine)]:min-h-[34px]';

interface ChipProps {
  label: string;
  count?: number;
  isActive: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
}

const Chip: React.FC<ChipProps> = ({ label, count, isActive, onClick, icon }) => (
  <button
    type="button"
    aria-pressed={isActive}
    onClick={onClick}
    className={`press inline-flex max-w-full items-center gap-1.5 rounded-pill border px-3 text-[13px] ${optionSize} ${focusRing} ${
      isActive
        ? 'border-transparent bg-emerald-700 font-semibold text-white dark:bg-emerald-400 dark:text-emerald-950'
        : `border-line bg-surface ${count === 0 ? 'text-faint' : 'text-body'} hover:border-emerald-600 dark:hover:border-emerald-400`
    }`}
  >
    {icon}
    <span className="truncate">{label}</span>
    {count !== undefined && <span className={`text-xs tabular-nums ${isActive ? '' : 'text-faint'}`}>{count}</span>}
  </button>
);

const Group: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div role="group" aria-label={title}>
    <h3 className="mb-2 text-sm font-semibold text-body">{title}</h3>
    {children}
  </div>
);

/** Long lists start short; whatever is selected stays visible. */
function ExpandableChips({ options, selected, onToggle }: { options: Array<{ value: string; count: number }>; selected: string[]; onToggle: (value: string) => void }) {
  const { t } = useBilingual();
  const [isExpanded, setIsExpanded] = useState(false);
  const visible = isExpanded ? options : options.filter((o, i) => i < VISIBLE_OPTIONS || selected.includes(o.value));
  const hiddenCount = options.length - visible.length;
  return (
    <div className="flex flex-wrap gap-1.5">
      {visible.map(({ value, count }) => (
        <Chip key={value} label={value} count={count} isActive={selected.includes(value)} onClick={() => onToggle(value)} />
      ))}
      {(hiddenCount > 0 || isExpanded) && options.length > VISIBLE_OPTIONS && (
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded(!isExpanded)}
          className={`press rounded-pill px-3 text-[13px] font-medium text-emerald-700 hover:bg-surface-hover dark:text-emerald-400 ${optionSize} ${focusRing}`}
        >
          {isExpanded ? t.searchLess : t.searchMore.replace('{n}', String(hiddenCount))}
        </button>
      )}
    </div>
  );
}

/** Every filter of the feed with the number of stories behind each choice. */
export const FilterPanel: React.FC<FilterPanelProps> = ({ articles, filters, counts, onChange }) => {
  const { lang, t } = useBilingual();

  // The order comes from the whole feed, so options do not jump around while counts change.
  const { categories, sources } = useMemo(() => {
    const perSource = new Map<string, number>();
    const present = new Set<string>();
    for (const a of articles) {
      perSource.set(a.sourceName, (perSource.get(a.sourceName) ?? 0) + 1);
      present.add(a.category);
    }
    const known: readonly string[] = CANONICAL_CATEGORIES;
    return {
      categories: [...known.filter((c) => present.has(c)), ...Array.from(present).filter((c) => !known.includes(c))],
      sources: Array.from(perSource).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name),
    };
  }, [articles]);

  const allTopics = useMemo(() => topTopics(articles.map((a) => a.tags), Infinity), [articles]);
  // Topics follow the current results: hundreds exist, only those that lead somewhere are worth showing.
  const topics = useMemo(() => {
    const live = allTopics
      .map(({ tag }) => ({ value: tag, count: counts.tags[tag] ?? 0 }))
      .filter((o) => o.count > 0 || filters.tags.includes(o.value))
      .sort((a, b) => b.count - a.count);
    const missing = filters.tags.filter((tag) => !live.some((o) => o.value === tag)).map((value) => ({ value, count: counts.tags[value] ?? 0 }));
    return [...missing, ...live.filter((o, i) => i < MAX_TOPICS || filters.tags.includes(o.value))];
  }, [allTopics, counts.tags, filters.tags]);

  const hasDates = filters.from !== null || filters.to !== null;
  const setDate = (edge: 'from' | 'to', value: string) => {
    const next = { from: filters.from, to: filters.to, [edge]: value || null };
    // Crossing the other end would match nothing: move that end along.
    if (next.from && next.to && next.from > next.to) next[edge === 'from' ? 'to' : 'from'] = value;
    onChange({ ...next, time: 'all' });
  };
  const dateField = (edge: 'from' | 'to', label: string) => (
    <label className="min-w-0 flex-1 text-xs text-muted">
      {label}
      <input
        type="date"
        value={filters[edge] ?? ''}
        onChange={(e) => setDate(edge, e.target.value)}
        className={`mt-1 block h-10 w-full min-w-0 rounded-md border bg-surface px-2 text-[13px] tabular-nums text-body dark:[color-scheme:dark] ${filters[edge] ? 'border-emerald-600 dark:border-emerald-400' : 'border-line-strong'} ${focusRing}`}
      />
    </label>
  );

  return (
    <div className="space-y-6">
      <Group title={t.timeHorizon}>
        <div className="flex flex-wrap gap-1.5">
          {([['all', t.timeAll], ['24h', t.time24h], ['7d', t.time7d]] as const).map(([value, label]) => (
            <Chip
              key={value}
              label={label}
              count={counts.time[value]}
              isActive={!hasDates && filters.time === value}
              onClick={() => onChange({ time: value, from: null, to: null })}
            />
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          {dateField('from', t.searchFrom)}
          {dateField('to', t.searchTo)}
        </div>
      </Group>

      <Group title={t.searchCategories}>
        <div className="-mx-2">
          {categories.map((category) => {
            const { icon: Icon, tone, tint } = getCategoryVisual(category);
            const isActive = filters.categories.includes(category);
            const count = counts.categories[category] ?? 0;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={isActive}
                onClick={() => onChange({ categories: toggleValue(filters.categories, category) })}
                className={`press flex min-h-[40px] w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] ${focusRing} ${
                  isActive ? `${tint} font-semibold text-body` : `${count === 0 ? 'text-faint' : 'text-body'} hover:bg-surface-hover`
                }`}
              >
                <Icon className={`h-[18px] w-[18px] shrink-0 ${tone}`} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{getCategoryLabel(category, lang)}</span>
                {isActive && <Check className={`pop h-4 w-4 shrink-0 ${tone}`} aria-hidden="true" />}
                <span className="text-xs tabular-nums text-faint">{count}</span>
              </button>
            );
          })}
        </div>
      </Group>

      <Group title={t.searchSources}>
        <ExpandableChips
          options={sources.map((value) => ({ value, count: counts.sources[value] ?? 0 }))}
          selected={filters.sources}
          onToggle={(value) => onChange({ sources: toggleValue(filters.sources, value) })}
        />
      </Group>

      {topics.length > 0 && (
        <Group title={t.techTags}>
          <ExpandableChips options={topics} selected={filters.tags} onToggle={(value) => onChange({ tags: toggleValue(filters.tags, value) })} />
        </Group>
      )}

      <Group title={t.searchStatus}>
        <div className="flex flex-wrap gap-1.5">
          {([['all', t.searchAny], ['unread', t.searchUnread], ['read', t.searchRead], ['saved', t.searchSaved]] as const).map(([value, label]) => (
            <Chip key={value} label={label} count={counts.status[value]} isActive={filters.status === value} onClick={() => onChange({ status: value })} />
          ))}
        </div>
      </Group>

      <Group title={t.searchLength}>
        <div className="flex flex-wrap gap-1.5">
          {([['all', t.searchAny], ['short', t.searchShort], ['medium', t.searchMedium], ['long', t.searchLong]] as const).map(([value, label]) => (
            <Chip key={value} label={label} count={counts.length[value]} isActive={filters.length === value} onClick={() => onChange({ length: value })} />
          ))}
        </div>
      </Group>

      <Group title={t.searchOrigin}>
        <div className="flex flex-wrap gap-1.5">
          {([['all', t.searchAny], ['vietnam', t.vnOrigins], ['global', t.globalOrigins]] as const).map(([value, label]) => (
            <Chip key={value} label={label} count={counts.origin[value]} isActive={filters.origin === value} onClick={() => onChange({ origin: value })} />
          ))}
        </div>
      </Group>

      <div>
        <Chip
          label={t.searchDiscussed}
          count={counts.discussed}
          isActive={filters.discussed}
          onClick={() => onChange({ discussed: !filters.discussed })}
          icon={<MessagesSquare className="h-4 w-4 shrink-0" aria-hidden="true" />}
        />
        <p className="mt-1.5 text-xs text-faint">{t.searchDiscussedHint}</p>
      </div>
    </div>
  );
};
