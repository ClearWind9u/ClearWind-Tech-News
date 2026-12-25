'use client';

import React, { useEffect, useState } from 'react';
import { Check, Newspaper } from 'lucide-react';
import { formatRelativeTime, getCategoryLabel, type NewsItem } from '@/types/news';
import { getCategoryVisual } from '@/lib/category_visuals';
import { useBilingual } from '../BilingualContext';

/** The page can be served from cache hours later: after mount the text is rendered again with the reader's clock. */
export const TimeAgo: React.FC<{ iso: string }> = ({ iso }) => {
  const { lang } = useBilingual();
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);
  return (
    <time key={isMounted ? 'client' : 'server'} dateTime={iso} suppressHydrationWarning>
      {formatRelativeTime(iso, lang)}
    </time>
  );
};

/** Short category names keep the tab bar and badges on one line; unknown categories use their full name. */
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

export const CategoryBadge: React.FC<{ category: string; className?: string }> = ({ category, className = '' }) => {
  const nameOf = useCategoryName();
  const { icon: Icon, tone } = getCategoryVisual(category);
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${tone} ${className}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {nameOf(category)}
    </span>
  );
};

interface StoryMetaProps {
  article: NewsItem;
  read?: boolean;
  /** Different outlets covering the same story; shown from 2 up. */
  sourcesCount?: number;
  showReadTime?: boolean;
  className?: string;
}

/** One line: source, age, reading time. */
export const StoryMeta: React.FC<StoryMetaProps> = ({ article, read = false, sourcesCount = 0, showReadTime = true, className = '' }) => {
  const { t } = useBilingual();
  return (
    <p className={`min-w-0 truncate text-xs text-faint ${className}`}>
      {read && (
        <span className="mr-1.5 inline-flex items-center gap-0.5 align-bottom text-emerald-700 dark:text-emerald-400">
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          {t.homeRead}
        </span>
      )}
      <span className="font-semibold text-muted">{article.sourceName}</span>
      {' · '}
      <TimeAgo iso={article.publishedAt} />
      {showReadTime && (
        <span className="hidden sm:inline">
          {' · '}
          {article.readTimeMinutes} {t.readTime}
        </span>
      )}
      {sourcesCount >= 2 && (
        <span className="ml-1.5 inline-flex items-center gap-1 align-bottom font-medium text-amber-800 dark:text-amber-300">
          <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
          {sourcesCount} {t.multiSourceBadge}
        </span>
      )}
    </p>
  );
};
