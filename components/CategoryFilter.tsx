'use client';

import React, { useEffect, useRef } from 'react';
import { LayoutGrid } from 'lucide-react';
import { getCategoryLabel } from '../types/news';
import { getCategoryVisual } from '../lib/category_visuals';
import { useBilingual } from './BilingualContext';
import { useCategoryName } from './home/StoryMeta';
import { scrollBehavior } from '../lib/scroll';

interface CategoryFilterProps {
  categories: string[];
  /** Empty = all. More than one only when chosen in the search dialog. */
  selected: string[];
  onSelect: (categories: string[]) => void;
}

/** Category tabs with icons; scrolls sideways on small screens and keeps the active tab in view. */
export const CategoryFilter: React.FC<CategoryFilterProps> = ({ categories, selected, onSelect }) => {
  const { lang, t } = useBilingual();
  const nameOf = useCategoryName();
  const rowRef = useRef<HTMLDivElement>(null);
  const firstSelected = selected[0];

  useEffect(() => {
    const row = rowRef.current;
    const tab = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !tab) return;
    row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: scrollBehavior() });
  }, [firstSelected]);

  const tabs = [
    { key: 'all', label: t.allCategories, title: t.allCategories, Icon: LayoutGrid, tone: 'text-body', isActive: selected.length === 0, next: [] as string[] },
    ...categories.map((category) => {
      const { icon, tone } = getCategoryVisual(category);
      const isOnly = selected.length === 1 && firstSelected === category;
      return {
        key: category, label: nameOf(category), title: getCategoryLabel(category, lang), Icon: icon, tone,
        isActive: selected.includes(category), next: isOnly ? [] : [category],
      };
    }),
  ];

  return (
    <div
      ref={rowRef}
      role="group"
      aria-label={t.categoryLabel}
      className="scrollbar-none relative flex min-w-0 flex-1 overflow-x-auto [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)]"
    >
      {tabs.map(({ key, label, title, Icon, tone, isActive, next }) => (
        <button
          key={key}
          type="button"
          aria-pressed={isActive}
          title={title}
          onClick={() => onSelect(next)}
          className={`press group relative flex h-14 shrink-0 items-center gap-2 px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400 ${
            isActive ? 'font-bold text-body' : 'font-medium text-muted hover:text-body'
          }`}
        >
          <Icon className={`h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-110 ${isActive ? tone : ''}`} aria-hidden="true" />
          {label}
          <span
            aria-hidden="true"
            className={`absolute inset-x-3 bottom-0 h-[3px] origin-left rounded-t-full bg-current transition-transform duration-300 ease-out ${tone} ${isActive ? 'scale-x-100' : 'scale-x-0'}`}
          />
        </button>
      ))}
      <span className="w-6 shrink-0" aria-hidden="true" />
    </div>
  );
};
