'use client';

import React from 'react';
import Link from 'next/link';
import { NewsItem, getCategoryLabel, formatRelativeTime } from '../types/news';
import { useBilingual } from './BilingualContext';
import { ArticleMedia } from './ArticleMedia';
import { Bookmark, Headphones, ListPlus, Check } from 'lucide-react';
import { MultiSourceInfo } from '../lib/trend_clustering';

interface NewsCardProps {
  article: NewsItem;
  onSelectArticle: (article: NewsItem) => void;
  onListen?: (article: NewsItem) => void;
  isFocused?: boolean;
  multiSourceInfo?: MultiSourceInfo;
  isInAudioQueue?: boolean;
  onToggleAudioQueue?: (article: NewsItem) => void;
}

export const cardIconButton =
  'relative z-10 inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-muted hover:text-body hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400';

/** Plain left click opens the in-app reader; modified clicks keep normal link behavior (new tab, copy link). */
export function isPlainClick(e: React.MouseEvent): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

export const NewsCard: React.FC<NewsCardProps> = ({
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
  const lead = (lang === 'vi' ? article.summary_vi : article.summary_en)[0];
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
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-surface transition-colors hover:border-line-strong ${
        isFocused ? 'border-emerald-600 ring-2 ring-emerald-600/30 dark:border-emerald-400' : 'border-line'
      }`}
    >
      <ArticleMedia src={article.thumbnailUrl} category={article.category} sourceName={article.sourceName} variant="card" />

      <div className="flex flex-1 flex-col px-4 pb-3 pt-3">
        <p className="mb-1.5 flex items-center gap-1.5 text-xs text-faint">
          {!read && (
            <>
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
              <span className="sr-only">{t.unreadBadge}</span>
            </>
          )}
          <span className="shrink-0 font-medium text-muted">{article.sourceName}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{getCategoryLabel(article.category, lang)}</span>
        </p>

        <h3 className={`mb-2 text-[15px] font-semibold leading-snug sm:text-base ${read ? 'text-muted' : 'text-body'}`}>
          <Link
            href={`/article/${article.id}`}
            prefetch={false}
            onClick={handleOpen}
            className="line-clamp-3 focus-visible:outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-emerald-600 dark:focus-visible:after:ring-emerald-400"
          >
            {title}
          </Link>
        </h3>

        {lead && <p className="mb-3 line-clamp-2 text-sm leading-relaxed text-muted">{lead}</p>}

        {sourcesCount >= 2 && (
          <p className="mb-2 text-xs text-amber-700 dark:text-amber-300">
            {sourcesCount} {t.multiSourceBadge}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <p className="min-w-0 truncate text-xs text-faint">
            <time dateTime={article.publishedAt}>{formatRelativeTime(article.publishedAt, lang)}</time> ·{' '}
            {article.readTimeMinutes} {t.readTime}
          </p>

          <div className="-mr-2 flex shrink-0 items-center">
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
                className={`${cardIconButton} ${isInAudioQueue ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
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
        </div>
      </div>
    </article>
  );
};
