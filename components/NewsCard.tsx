'use client';

import React from 'react';
import Link from 'next/link';
import type { NewsItem } from '../types/news';
import type { MultiSourceInfo } from '../lib/trend_clustering';
import { ArticleMedia } from './ArticleMedia';
import { CardActions } from './home/CardActions';
import { CategoryBadge, StoryMeta } from './home/StoryMeta';
import { cardLink } from './home/styles';
import { useStory } from './home/useStory';

export interface StoryItemProps {
  article: NewsItem;
  /** Position on the page, for the staggered entrance. */
  index: number;
  onSelectArticle: (article: NewsItem) => void;
  onListen: (article: NewsItem) => void;
  /** Selected with J/K. */
  isFocused: boolean;
  multiSourceInfo?: MultiSourceInfo;
  isInAudioQueue: boolean;
  onToggleAudioQueue: (article: NewsItem) => void;
}

/**
 * Feed card. `feature` is the wide opener of a page; the others are tiles from sm up and
 * text-first rows with a small picture on phones, so more headlines fit on one screen.
 * Without a photo the drawing is a shorter band and the summary gets the room instead.
 */
export const NewsCard: React.FC<StoryItemProps & { feature?: boolean }> = ({
  article, index, onSelectArticle, onListen, isFocused, multiSourceInfo, isInAudioQueue, onToggleAudioQueue, feature = false,
}) => {
  const { title, lead, read, linkProps } = useStory(article, onSelectArticle);

  const frame = feature
    ? 'rounded-lg border bg-surface sm:col-span-2 md:flex-row'
    : 'border-b max-sm:pb-1 max-sm:pt-4 sm:rounded-lg sm:border sm:bg-surface';
  const outline = isFocused ? 'border-emerald-600 ring-2 ring-emerald-600/40 dark:border-emerald-400' : 'border-line hover:border-line-strong';

  return (
    <div className={`reveal ${feature ? 'sm:col-span-2' : ''}`} style={{ '--i': index } as React.CSSProperties}>
      <article id={`article-card-${article.id}`} className={`lift group relative flex h-full scroll-mt-36 flex-col ${frame} ${outline}`}>
        <div className={feature ? 'relative md:w-[54%]' : 'contents sm:relative sm:block'}>
          <ArticleMedia
            src={article.thumbnailUrl}
            category={article.category}
            seed={article.id}
            width={feature ? 1000 : 720}
            className={`${read ? 'opacity-60' : ''} ${
              feature
                ? 'aspect-[16/9] rounded-t-[15px] md:absolute md:inset-0 md:aspect-auto md:rounded-l-[15px] md:rounded-tr-none'
                : `max-sm:absolute max-sm:right-0 max-sm:top-4 max-sm:h-20 max-sm:w-28 max-sm:rounded-sm sm:rounded-t-[15px] ${article.thumbnailUrl ? 'sm:aspect-[16/9]' : 'sm:aspect-[5/2]'}`
            }`}
          />
          <CategoryBadge
            category={article.category}
            className={
              feature
                ? 'absolute bottom-3 left-3 rounded-pill bg-surface px-2.5 py-1'
                : 'max-sm:mb-1 sm:absolute sm:bottom-3 sm:left-3 sm:rounded-pill sm:bg-surface sm:px-2.5 sm:py-1'
            }
          />
        </div>

        <div className={`flex min-w-0 flex-1 flex-col ${feature ? 'p-4 sm:p-5' : 'sm:px-4 sm:pt-3.5'}`}>
          <h3
            className={`text-pretty font-bold leading-snug transition-colors group-hover:text-emerald-700 dark:group-hover:text-emerald-300 ${
              read ? 'text-muted' : 'text-body'
            } ${feature ? 'text-xl sm:text-2xl' : 'text-base max-sm:min-h-[60px] max-sm:pr-32 sm:text-[17px]'}`}
          >
            <Link {...linkProps} className={`${cardLink} ${feature ? 'line-clamp-4' : 'line-clamp-3'}`}>
              {title}
            </Link>
          </h3>
          {lead && (
            <p className={`mt-2 text-sm leading-relaxed text-muted ${feature ? 'line-clamp-3 md:line-clamp-4' : article.thumbnailUrl ? 'line-clamp-2 max-sm:hidden' : 'line-clamp-5 max-sm:hidden'}`}>{lead}</p>
          )}
          <div className={`mt-auto flex items-center justify-between gap-2 pt-2 ${feature ? '-mb-2 -mr-2' : 'max-sm:pt-0 sm:-mr-2 sm:pb-2'}`}>
            <StoryMeta article={article} read={read} sourcesCount={multiSourceInfo?.sourcesCount} />
            <CardActions article={article} onListen={onListen} isInAudioQueue={isInAudioQueue} onToggleAudioQueue={onToggleAudioQueue} overlay />
          </div>
        </div>
      </article>
    </div>
  );
};
