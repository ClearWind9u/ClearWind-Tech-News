'use client';

import React from 'react';
import Link from 'next/link';
import { NewsItem, getCategoryLabel, formatRelativeTime } from '../types/news';
import { useBilingual } from './BilingualContext';
import { ArticleMedia } from './ArticleMedia';
import { cardIconButton, isPlainClick } from './NewsCard';
import { Bookmark, Headphones, ListPlus, Check } from 'lucide-react';
import { MultiSourceInfo } from '../lib/trend_clustering';

interface NewsRowCompactProps {
  article: NewsItem;
  onSelectArticle: (article: NewsItem) => void;
  onListen?: (article: NewsItem) => void;
  isFocused?: boolean;
  multiSourceInfo?: MultiSourceInfo;
  isInAudioQueue?: boolean;
  onToggleAudioQueue?: (article: NewsItem) => void;
}

export const NewsRowCompact: React.FC<NewsRowCompactProps> = ({
  article,
  onSelectArticle,
  onListen,
  isFocused = false,
  multiSourceInfo,
  isInAudioQueue = false,
  onToggleAudioQueue,
}) => {
  const { lang, t, toggleBookmark, isBookmarked, isRead } = useBilingual();

  const title = (lang === 'vi' ? article.title_vi : article.title_en) || article.title_vi;
  const read = isRead(article.id);
  const saved = isBookmarked(article.id);
  const sourcesCount = multiSourceInfo?.sourcesCount ?? 0;

  const handleOpen = (e: React.MouseEvent) => {
    if (!isPlainClick(e)) return;
    e.preventDefault();
    onSelectArticle(article);
  };

  return (
    <article
      id={`article-card-${article.id}`}
      className={`group relative flex items-center gap-3 rounded-xl border bg-surface px-3 py-2.5 transition-colors hover:border-line-strong sm:px-4 ${
        isFocused ? 'border-emerald-600 ring-2 ring-emerald-600/30 dark:border-emerald-400' : 'border-line'
      }`}
    >
      <ArticleMedia src={article.thumbnailUrl} category={article.category} sourceName={article.sourceName} variant="thumb" />

      <div className="min-w-0 flex-1">
        <h3 className={`text-sm font-semibold leading-snug sm:text-[15px] ${read ? 'text-muted' : 'text-body'}`}>
          <Link
            href={`/article/${article.id}`}
            prefetch={false}
            onClick={handleOpen}
            className="line-clamp-2 focus-visible:outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-emerald-600 dark:focus-visible:after:ring-emerald-400"
          >
            {title}
          </Link>
        </h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-faint">
          {!read && (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              <span className="sr-only">{t.unreadBadge}</span>
            </>
          )}
          <span className="font-medium text-muted">{article.sourceName}</span>
          <span aria-hidden="true">·</span>
          <span>{getCategoryLabel(article.category, lang)}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={article.publishedAt}>{formatRelativeTime(article.publishedAt, lang)}</time>
          {sourcesCount >= 2 && (
            <span className="text-amber-700 dark:text-amber-300">
              · {sourcesCount} {t.multiSourceBadge}
            </span>
          )}
        </p>
      </div>

      <div className="flex shrink-0 items-center">
        <button
          type="button"
          onClick={() => (onListen ? onListen(article) : onSelectArticle(article))}
          className={cardIconButton}
          aria-label={t.listenSummary}
          title={t.listenSummary}
        >
          <Headphones className="h-4 w-4" aria-hidden="true" />
        </button>
        {onToggleAudioQueue && (
          <button
            type="button"
            onClick={() => onToggleAudioQueue(article)}
            className={`${cardIconButton} hidden sm:inline-flex ${isInAudioQueue ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
            aria-pressed={isInAudioQueue}
            aria-label={isInAudioQueue ? t.removeFromQueue : t.addToQueue}
            title={isInAudioQueue ? t.removeFromQueue : t.addToQueue}
          >
            {isInAudioQueue ? <Check className="h-4 w-4" aria-hidden="true" /> : <ListPlus className="h-4 w-4" aria-hidden="true" />}
          </button>
        )}
        <button
          type="button"
          onClick={() => toggleBookmark(article)}
          className={`${cardIconButton} ${saved ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
          aria-pressed={saved}
          aria-label={t.saveArticle}
          title={saved ? t.removeBookmark : t.saveArticle}
        >
          <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};
