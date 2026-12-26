'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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

/** Where the line under the active tab is. */
interface Bar {
  x: number;
  width: number;
  /** It slides to a tab the reader chose; loading the page or changing the width puts it there at once. */
  isSliding: boolean;
}

/** All, the followed topics and the categories; scrolls sideways on small screens and keeps the active tab in view. */
export const CategoryFilter: React.FC<CategoryFilterProps> = ({ categories, selected, onSelect, isFollowing, onOpenFollowing, followingOpensDialog }) => {
  const { lang, t } = useBilingual();
  const rowRef = useRef<HTMLDivElement>(null);
  const firstSelected = selected[0];
  /** One line for one active tab. Without it (server, several categories) every active tab draws its own. */
  const [bar, setBar] = useState<Bar | null>(null);
  const hasBar = bar !== null && selected.length <= 1;

  const measure = useCallback((isSliding: boolean) => {
    const row = rowRef.current;
    const tab = row?.querySelector('[aria-pressed="true"]');
    if (!row || !tab) return;
    const { left, width } = tab.getBoundingClientRect();
    const x = left - row.getBoundingClientRect().left + row.scrollLeft;
    setBar((current) => (current?.x === x && current.width === width ? current : { x, width, isSliding }));
  }, []);
  useEffect(() => {
    measure(navigator.userActivation?.hasBeenActive ?? false);
  }, [measure, firstSelected, isFollowing]);
  // Labels change width with the language, the web font and the text size.
  useEffect(() => {
    const observer = new ResizeObserver(() => measure(false));
    rowRef.current?.querySelectorAll('button').forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [measure, lang]);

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
        isActive ? `font-semibold text-accent ${hasBar ? 'border-transparent' : 'border-accent'}` : 'border-transparent text-muted hover:text-body'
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
      {hasBar && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 left-0 w-px origin-left border-t-2 border-accent ${bar.isSliding ? 'slide' : ''}`}
          style={{ transform: `translateX(${bar.x}px) scaleX(${bar.width})` }}
        />
      )}
    </div>
  );
};
