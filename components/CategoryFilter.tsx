'use client';

import React from 'react';
import { getCategoryLabel } from '../types/news';
import { useBilingual } from './BilingualContext';

export interface CategoryFilterProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  /** Most used tags with their article counts, most frequent first. */
  topTags: Array<{ tag: string; count: number }>;
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
}

const chipBase =
  'inline-flex min-h-[36px] shrink-0 items-center rounded-full border px-3 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400';
const chipIdle = 'border-line text-muted hover:text-body hover:border-line-strong';
const chipActive = 'border-transparent bg-body text-canvas font-semibold';

export const CategoryFilter: React.FC<CategoryFilterProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
  topTags,
  selectedTag,
  onSelectTag,
}) => {
  const { lang, t } = useBilingual();

  return (
    <section aria-label={t.filters} className="mb-6 space-y-3">
      {/* Categories */}
      <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto scrollbar-none touch-pan-x">
        <div className="flex gap-2 w-max" role="group" aria-label={t.categoryLabel}>
          {['all', ...categories].map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectCategory(category)}
                className={`${chipBase} ${isActive ? chipActive : chipIdle}`}
              >
                {category === 'all' ? t.allCategories : getCategoryLabel(category, lang)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Topics: most used tags */}
      {topTags.length > 0 && (
        <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto scrollbar-none touch-pan-x">
          <div className="flex items-center gap-1.5 w-max" role="group" aria-labelledby="topic-chips-label">
            <span id="topic-chips-label" className="mr-1 text-xs text-faint">{t.techTags}</span>
            {topTags.map(({ tag, count }) => {
              const isActive = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onSelectTag(isActive ? null : tag)}
                  className={`inline-flex min-h-[36px] shrink-0 items-center rounded-md px-2 text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400 ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold'
                      : 'text-muted hover:text-body hover:bg-surface-hover'
                  }`}
                >
                  {tag}
                  <span className="ml-1 text-faint tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
