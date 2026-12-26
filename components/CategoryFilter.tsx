'use client';

import React, { useEffect, useRef } from 'react';
import { useBilingual } from './BilingualContext';
import { getCategoryLabel } from '../types/news';

interface CategoryFilterProps {
  categories: readonly string[];
  /** Empty = all. More than one only when chosen in the search dialog. */
  selected: string[];
  onSelect: (categories: string[]) => void;
  isFollowing: boolean;
  onOpenFollowing: () => void;
  /** The Following tab opens a dialog instead of a feed. */
  followingOpensDialog: boolean;
}

/** All, the followed topics and the categories; scrolls sideways on small screens and keeps the active tab in view. */
export const CategoryFilter: React.FC<CategoryFilterProps> = ({ categories, selected, onSelect, isFollowing, onOpenFollowing, followingOpensDialog }) => {
  const { lang, t } = useBilingual();
  const rowRef = useRef<HTMLDivElement>(null);
  const firstSelected = selected[0];

  useEffect(() => {
    const row = rowRef.current;
    const tab = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && tab) row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
  }, [firstSelected, isFollowing]);

  const tab = (label: string, isActive: boolean, onClick: () => void, opensDialog = false) => (
    <button
      key={label}
      type="button"
      aria-pressed={opensDialog ? undefined : isActive}
      aria-haspopup={opensDialog ? 'dialog' : undefined}
      onClick={onClick}
      className={`h-11 shrink-0 border-b-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent ${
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
      className="scrollbar-none relative -mb-px flex min-w-0 flex-1 gap-6 overflow-x-auto pr-6 max-lg:[mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)]"
    >
      {tab(t.allCategories, selected.length === 0 && !isFollowing, () => onSelect([]))}
      {tab(t.homeFollowing, isFollowing, onOpenFollowing, followingOpensDialog)}
      {categories.map((category) => tab(getCategoryLabel(category, lang), selected.includes(category), () => onSelect([category])))}
    </div>
  );
};
