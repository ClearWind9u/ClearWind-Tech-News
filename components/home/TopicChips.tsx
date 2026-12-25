'use client';

import React from 'react';
import { focusRing } from './styles';

interface TopicChipsProps {
  topics: Array<{ tag: string; count: number }>;
  selected: string[];
  onToggle: (tag: string) => void;
}

/** Topic buttons; the parent decides whether they wrap or scroll. */
export const TopicChips: React.FC<TopicChipsProps> = ({ topics, selected, onToggle }) => (
  <>
    {topics.map(({ tag, count }) => {
      const isActive = selected.includes(tag);
      return (
        <button
          key={tag}
          type="button"
          aria-pressed={isActive}
          onClick={() => onToggle(tag)}
          className={`press inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-pill border px-3.5 text-sm ${focusRing} ${
            isActive
              ? 'border-transparent bg-emerald-700 font-semibold text-white dark:bg-emerald-400 dark:text-emerald-950'
              : 'border-line bg-surface text-body hover:border-emerald-600 hover:text-emerald-700 dark:hover:border-emerald-400 dark:hover:text-emerald-300'
          }`}
        >
          {tag}
          <span className={`text-xs tabular-nums ${isActive ? '' : 'text-faint'}`}>{count}</span>
        </button>
      );
    })}
  </>
);
