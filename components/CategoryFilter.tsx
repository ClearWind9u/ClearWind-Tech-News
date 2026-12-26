'use client';

import React, { useEffect, useRef } from 'react';
import { useBilingual } from './BilingualContext';
import { useCategoryName } from './home/StoryMeta';

interface CategoryFilterProps {
  categories: readonly string[];
  /** Empty = all. More than one only when chosen in the search dialog. */
  selected: string[];
  onSelect: (categories: string[]) => void;
}

/** Category tabs; scrolls sideways on small screens and keeps the active tab in view. */
export const CategoryFilter: React.FC<CategoryFilterProps> = ({ categories, selected, onSelect }) => {
  const { t } = useBilingual();
  const nameOf = useCategoryName();
  const rowRef = useRef<HTMLDivElement>(null);
  const firstSelected = selected[0];

  useEffect(() => {
    const row = rowRef.current;
    const tab = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && tab) row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
  }, [firstSelected]);

  const tab = (label: string, isActive: boolean, next: string[]) => (
    <button
      key={label}
      type="button"
      aria-pressed={isActive}
      onClick={() => onSelect(next)}
      className={`-mb-px h-11 shrink-0 border-b-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent ${
        isActive ? 'border-accent font-semibold text-accent' : 'border-transparent text-muted hover:text-body'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div
      ref={rowRef}
      role="group"
      aria-label={t.categoryLabel}
      className="scrollbar-none relative flex min-w-0 flex-1 gap-6 overflow-x-auto pr-6 max-lg:[mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)]"
    >
      {tab(t.allCategories, selected.length === 0, [])}
      {categories.map((category) => tab(nameOf(category), selected.includes(category), [category]))}
    </div>
  );
};
