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
  /** Said when there are no stories, with a way out. */
  empty: { title: string; hint: string; action: string; onAction: () => void };
  onRetry: () => void;
  /** Stories published since the last visit. */
  newCount: number;
  /** The last of them in this list. */
  lastNewId?: string;
}

const MAX_COUNT = 99;

/** One page of stories, or an explanation when there are none. */
export const FeedList: React.FC<FeedListProps> = ({ stories, status, isByDay, showCategory, convergence, clock, empty, onRetry, newCount, lastNewId }) => {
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
        <Mascot size={88} className="tilt" />
        <h2 className="mt-5 text-lg font-extrabold">{empty.title}</h2>
        <p className="mb-5 mt-1 max-w-sm text-sm text-muted">{empty.hint}</p>
        <button type="button" onClick={empty.onAction} className={primaryButton}>{empty.action}</button>
      </div>
    );
  }

  const list = (items: NewsItem[]) => (
    <ul className="divide-y divide-line">
      {items.map((article) => (
        <li key={article.id} className="relative">
          <StoryRow article={article} clock={clock} coverage={convergence.get(article.id)} isUnderDay={isByDay} showCategory={showCategory} />
          {/* Lies over the border between two rows, so nothing moves when it appears after the page has loaded. */}
          {article.id === lastNewId && (
            <p className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex translate-y-1/2 gap-3 bg-canvas text-xs font-semibold text-accent before:mt-[9px] before:h-px before:flex-1 before:bg-accent after:mt-[9px] after:h-px after:flex-1 after:bg-accent">
              {t.homeReadUpTo}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
  if (!isByDay) return list(stories);

  const today = localDay(clock.now, clock);
  return (
    <>
      {groupByDay(stories, clock).map(({ day, stories: sameDay }, index) => (
        <section key={day} className="mt-4 border-t-2 border-body">
          <div className="flex items-baseline justify-between gap-3 pt-2 text-sm">
            <h2 className="font-extrabold">
              {dayHeading(day, today, lang, { today: t.homeToday, yesterday: t.homeYesterday })}
            </h2>
            {index === 0 && newCount > 0 && (
              <p className="shrink-0 font-semibold tabular-nums text-accent">
                {t.homeNewStories.replace('{n}', newCount > MAX_COUNT ? `${MAX_COUNT}+` : String(newCount))}
              </p>
            )}
          </div>
          {list(sameDay)}
        </section>
      ))}
    </>
  );
};
