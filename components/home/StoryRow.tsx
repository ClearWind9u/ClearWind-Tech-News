'use client';

import React from 'react';
import Link from 'next/link';
import type { NewsItem } from '@/types/news';
import { localTime, shortDate, storyTime, type Clock } from '@/lib/feed_days';
import type { MultiSourceInfo } from '@/lib/trend_clustering';
import { ArticleMedia } from '../ArticleMedia';
import { StoryMeta } from './StoryMeta';
import { storyLink } from './styles';
import { useStory } from './useStory';

interface StoryRowProps {
  article: NewsItem;
  clock: Clock;
  coverage?: MultiSourceInfo;
  /** The day heading above already says the date. */
  isUnderDay?: boolean;
  showCategory?: boolean;
}

/** One line of the feed: time | headline, summary, source | photo. On phones the time moves into the last line. */
export const StoryRow: React.FC<StoryRowProps> = ({ article, clock, coverage, isUnderDay = false, showCategory }) => {
  const { title, lead, read, linkProps } = useStory(article);
  const time = localTime(article.publishedAt, clock);

  return (
    <article className="relative flex scroll-mb-4 scroll-mt-28 gap-4 py-3 sm:gap-6">
      <time dateTime={article.publishedAt} className="hidden w-11 shrink-0 pt-0.5 text-sm tabular-nums text-muted sm:block">
        {time}
        {!isUnderDay && <span className="block text-xs">{shortDate(article.publishedAt, clock)}</span>}
      </time>
      <div className="min-w-0 max-w-[720px] flex-1">
        {/* line-clamp cuts at the box; the 2px keep the underline of the last line inside it. */}
        <h3 className={`line-clamp-3 text-pretty text-base font-semibold sm:-mb-0.5 sm:pb-0.5 sm:text-lg ${read ? 'text-muted' : 'text-body'}`}>
          <Link {...linkProps} className={storyLink}>
            {title}
          </Link>
        </h3>
        <p className="mt-0.5 line-clamp-2 text-pretty text-sm text-muted max-sm:hidden">{lead}</p>
        <div className="mt-1.5">
          <StoryMeta
            article={article}
            read={read}
            time={isUnderDay ? time : storyTime(article.publishedAt, clock)}
            timeClassName="sm:hidden"
            coverage={coverage}
            showCategory={showCategory}
          />
        </div>
      </div>
      <ArticleMedia src={article.thumbnailUrl} width={320} className="ml-auto aspect-video w-24 self-start sm:w-40" />
    </article>
  );
};
