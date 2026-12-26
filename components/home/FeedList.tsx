'use client';

import React from 'react';
import type { NewsItem } from '@/types/news';
import { dayHeading, groupByDay, localDay, type Clock } from '@/lib/feed_days';
import type { MultiSourceInfo } from '@/lib/trend_clustering';
import { useBilingual } from '../BilingualContext';
import { Mascot } from '../brand/Mascot';
import { FeedSkeleton } from '../NewsSkeleton';
import type { FeedStatus } from './FeedNotice';
import { StoryRow } from './StoryRow';
import { primaryButton } from './styles';

interface FeedListProps {
  stories: NewsItem[];
  status: FeedStatus;
  /** Day headings only make sense while the list is in time order. */
  isByDay: boolean;
  showCategory: boolean;
  convergence: Map<string, MultiSourceInfo>;
  clock: Clock;
  onReset: () => void;
  onRetry: () => void;
}

/** One page of stories, or an explanation when there are none. */
export const FeedList: React.FC<FeedListProps> = ({ stories, status, isByDay, showCategory, convergence, clock, onReset, onRetry }) => {
  const { lang, t } = useBilingual();

  if (status === 'loading') {
    return (
      <>
        <p className="sr-only" role="status">{t.homeLoadingStories}</p>
        <FeedSkeleton />
      </>
    );
  }
  if (status === 'failed') {
    return (
      <div className="py-16 text-center" role="alert">
        <p className="mb-5 text-base text-muted">{t.homeLoadFailed}</p>
        <button type="button" onClick={onRetry} className={primaryButton}>{t.retry}</button>
      </div>
    );
  }
  if (stories.length === 0) {
    return (
      <div className="flex flex-col items-center py-12 text-center">
        <Mascot size={88} />
        <h2 className="mt-5 text-lg font-extrabold">{t.noResults}</h2>
        <p className="mb-5 mt-1 max-w-sm text-sm text-muted">{t.noResultsHint}</p>
        <button type="button" onClick={onReset} className={primaryButton}>{t.resetFilters}</button>
      </div>
    );
  }

  const list = (items: NewsItem[]) => (
    <ul className="divide-y divide-line">
      {items.map((article) => (
        <li key={article.id}>
          <StoryRow article={article} clock={clock} coverage={convergence.get(article.id)} isUnderDay={isByDay} showCategory={showCategory} />
        </li>
      ))}
    </ul>
  );
  if (!isByDay) return list(stories);

  const today = localDay(clock.now, clock);
  return (
    <>
      {groupByDay(stories, clock).map(({ day, stories: sameDay }) => (
        <section key={day} className="mt-4 border-t-2 border-body">
          <h2 className="pt-2 text-sm font-extrabold">
            {dayHeading(day, today, lang, { today: t.homeToday, yesterday: t.homeYesterday })}
          </h2>
          {list(sameDay)}
        </section>
      ))}
    </>
  );
};
