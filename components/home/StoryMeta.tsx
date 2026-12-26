'use client';

import React from 'react';
import { Bookmark } from 'lucide-react';
import { getCategoryLabel, type NewsItem } from '@/types/news';
import type { MultiSourceInfo } from '@/lib/trend_clustering';
import { useBilingual } from '../BilingualContext';
import { iconButton } from './styles';

/** Short category names keep the tab bar and the meta line on one line; unknown categories use their full name. */
export function useCategoryName(): (category: string) => string {
  const { lang, t } = useBilingual();
  const names: Record<string, string> = {
    'AI & Machine Learning': t.homeCatAi,
    'Software Engineering': t.homeCatCode,
    Cybersecurity: t.homeCatSecurity,
    'DevOps & Cloud': t.homeCatCloud,
    'Mobile & Web': t.homeCatMobile,
    'Tech Trends & Startups': t.homeCatTrends,
  };
  return (category) => names[category] ?? getCategoryLabel(category, lang);
}

const SaveButton: React.FC<{ article: NewsItem }> = ({ article }) => {
  const { t, toggleBookmark, isBookmarked } = useBilingual();
  const saved = isBookmarked(article.id);
  return (
    <button
      type="button"
      onClick={() => toggleBookmark(article)}
      className={`${iconButton} relative z-10 -my-3 -mr-3.5 ${saved ? '!text-accent' : ''}`}
      aria-pressed={saved}
      aria-label={t.saveArticle}
      title={saved ? t.removeBookmark : t.saveArticle}
    >
      <Bookmark key={String(saved)} className={`h-4 w-4 ${saved ? 'pop fill-current' : ''}`} aria-hidden="true" />
    </button>
  );
};

interface StoryMetaProps {
  article: NewsItem;
  read: boolean;
  /** Shown first; `timeClassName` hides it where the row has its own time column. */
  time: string;
  timeClassName?: string;
  coverage?: MultiSourceInfo;
}

/** Last line of every teaser: time, source, number of outlets, category, and the save button. */
export const StoryMeta: React.FC<StoryMetaProps> = ({ article, read, time, timeClassName = '', coverage }) => {
  const { t } = useBilingual();
  const nameOf = useCategoryName();
  return (
    <div className="flex items-center justify-between gap-2 text-xs text-muted">
      <p className="min-w-0 truncate">
        <span className={`tabular-nums ${timeClassName}`}>
          <time dateTime={article.publishedAt}>{time}</time>
          {' · '}
        </span>
        <span className="font-semibold">{article.sourceName}</span>
        {' · '}
        {coverage && coverage.sourcesCount >= 2 && (
          <span title={coverage.sourceNames.join(', ')}>
            {t.homeSources.replace('{n}', String(coverage.sourcesCount))}
            {' · '}
          </span>
        )}
        {nameOf(article.category)}
        {read && <span className="sr-only"> · {t.homeRead}</span>}
      </p>
      <SaveButton article={article} />
    </div>
  );
};
