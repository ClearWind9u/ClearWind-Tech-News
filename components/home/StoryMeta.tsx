'use client';

import React from 'react';
import { Bookmark } from 'lucide-react';
import { getCategoryLabel, type NewsItem } from '@/types/news';
import type { MultiSourceInfo } from '@/lib/trend_clustering';
import { useBilingual } from '../BilingualContext';
import { usePopOnIncrease } from '../usePopOnIncrease';
import { iconButton } from './styles';

const SaveButton: React.FC<{ article: NewsItem }> = ({ article }) => {
  const { t, toggleBookmark, isBookmarked } = useBilingual();
  const saved = isBookmarked(article.id);
  const pop = usePopOnIncrease(Number(saved));
  return (
    <button
      type="button"
      onClick={() => toggleBookmark(article)}
      className={`${iconButton} relative z-10 -my-3 -mr-3.5 ${saved ? '!text-accent' : ''}`}
      aria-pressed={saved}
      aria-label={t.saveArticle}
      title={saved ? t.removeBookmark : t.saveArticle}
    >
      <Bookmark className={`h-4 w-4 ${pop} ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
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
  showCategory?: boolean;
}

/** Last line of every teaser: time, source, number of outlets, comments, category, and the save button. */
export const StoryMeta: React.FC<StoryMetaProps> = ({ article, read, time, timeClassName = '', coverage, showCategory = true }) => {
  const { lang, t } = useBilingual();
  return (
    <div className="flex items-center justify-between gap-2 text-xs text-muted">
      <p className="min-w-0 truncate">
        <span className={`tabular-nums ${timeClassName}`}>
          <time dateTime={article.publishedAt}>{time}</time>
          {' · '}
        </span>
        <span className="font-semibold">{article.sourceName}</span>
        {coverage && coverage.sourcesCount >= 2 && (
          <span title={coverage.sourceNames.join(', ')}> · {t.homeSources.replace('{n}', String(coverage.sourcesCount))}</span>
        )}
        {article.commentsCount > 0 && ` · ${t.homeComments.replace('{n}', String(article.commentsCount))}`}
        {/* Next to a photo a phone has no room for it. */}
        {showCategory && <span className={article.thumbnailUrl ? 'max-sm:hidden' : ''}> · {getCategoryLabel(article.category, lang)}</span>}
        {read && <span className="sr-only"> · {t.homeRead}</span>}
      </p>
      <SaveButton article={article} />
    </div>
  );
};
