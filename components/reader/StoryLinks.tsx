'use client';

import React from 'react';
import Link from 'next/link';
import type { NewsItem } from '../../types/news';
import { useBilingual } from '../BilingualContext';
import { Cover } from './Cover';
import { focusRing } from './styles';

interface StoryLinksProps {
  stories: NewsItem[];
  /** Opens the story in place; without it every row links to the article page. */
  onSelect?: (article: NewsItem) => void;
}

/** Compact list of stories with thumbnails. */
export const StoryLinks: React.FC<StoryLinksProps> = ({ stories, onSelect }) => {
  const { lang, t } = useBilingual();
  const rowClass = `group -mx-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-md p-2 text-left transition-colors hover:bg-surface-hover ${focusRing}`;
  return (
    <ul className="space-y-1">
      {stories.map((story, index) => {
        const content = (
          <>
            <Cover article={story} width={240} className="h-16 w-24 shrink-0 rounded-sm" />
            <span className="min-w-0">
              <span className="line-clamp-3 text-sm font-semibold leading-snug text-body group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                {(lang === 'vi' ? story.title_vi : story.title_en) || story.title_vi}
              </span>
              <span className="mt-1 block text-xs text-muted">
                {story.sourceName} · {story.readTimeMinutes} {t.readTime}
              </span>
            </span>
          </>
        );
        return (
          <li key={story.id} className="reveal" style={{ '--i': index } as React.CSSProperties}>
            {onSelect ? (
              <button type="button" onClick={() => onSelect(story)} className={rowClass}>
                {content}
              </button>
            ) : (
              <Link href={`/article/${story.id}`} className={rowClass}>
                {content}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
};
