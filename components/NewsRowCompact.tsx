'use client';

import React from 'react';
import Link from 'next/link';
import { ArticleMedia } from './ArticleMedia';
import type { StoryItemProps } from './NewsCard';
import { CardActions } from './home/CardActions';
import { CategoryBadge, StoryMeta } from './home/StoryMeta';
import { cardLink } from './home/styles';
import { useStory } from './home/useStory';

/** Dense list line for readers who scan headlines only. */
export const NewsRowCompact: React.FC<StoryItemProps> = ({
  article, index, onSelectArticle, onListen, isFocused, multiSourceInfo, isInAudioQueue, onToggleAudioQueue,
}) => {
  const { title, read, linkProps } = useStory(article, onSelectArticle);

  return (
    <div className="reveal" style={{ '--i': index } as React.CSSProperties}>
      <article
        id={`article-card-${article.id}`}
        className={`group relative flex scroll-mt-36 items-center gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-surface-hover sm:gap-4 ${
          isFocused ? 'bg-surface-hover ring-2 ring-emerald-600 dark:ring-emerald-400' : ''
        }`}
      >
        <ArticleMedia
          src={article.thumbnailUrl}
          category={article.category}
          seed={article.id}
          width={240}
          className={`hidden h-[60px] w-24 rounded-sm sm:block ${read ? 'opacity-60' : ''}`}
        />
        <div className="min-w-0 flex-1">
          <h3 className={`text-[15px] font-semibold leading-snug transition-colors group-hover:text-emerald-700 dark:group-hover:text-emerald-300 sm:text-base ${read ? 'text-muted' : 'text-body'}`}>
            <Link {...linkProps} className={`line-clamp-2 ${cardLink}`}>
              {title}
            </Link>
          </h3>
          <div className="mt-1 flex min-w-0 items-center gap-2.5">
            <CategoryBadge category={article.category} className="shrink-0" />
            <StoryMeta article={article} read={read} sourcesCount={multiSourceInfo?.sourcesCount} />
          </div>
        </div>
        <CardActions article={article} onListen={onListen} isInAudioQueue={isInAudioQueue} onToggleAudioQueue={onToggleAudioQueue} />
      </article>
    </div>
  );
};
