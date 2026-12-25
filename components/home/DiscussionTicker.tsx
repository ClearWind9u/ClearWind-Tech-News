'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowBigUp, MessageCircle, MessagesSquare, Pause, Play } from 'lucide-react';
import type { NewsItem } from '@/types/news';
import { useBilingual } from '../BilingualContext';
import { focusRing, iconButton } from './styles';
import { useStory } from './useStory';

const MIN_STORIES = 4;
/** Reading speed: every story gets the same time on screen however many there are. */
const SECONDS_PER_STORY = 9;

interface TickerItemProps {
  article: NewsItem;
  onSelectArticle: (article: NewsItem) => void;
}

const TickerItem: React.FC<TickerItemProps> = ({ article, onSelectArticle }) => {
  const { t } = useBilingual();
  const { title, linkProps } = useStory(article, onSelectArticle);
  return (
    <li className="shrink-0">
      <Link {...linkProps} className={`group flex min-h-[44px] items-center gap-3 rounded-xs px-4 text-sm ${focusRing} focus-visible:!outline-offset-[-3px]`}>
        <span className="max-w-[26rem] truncate font-medium text-body group-hover:text-emerald-700 dark:group-hover:text-emerald-300">{title}</span>
        <span className="flex shrink-0 items-center gap-2.5 text-xs text-muted tabular-nums">
          {article.upvotes > 0 && (
            <span className="inline-flex items-center gap-1" title={t.engagementPoints}>
              <ArrowBigUp className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              {article.upvotes}
              <span className="sr-only"> {t.engagementPoints}</span>
            </span>
          )}
          {article.commentsCount > 0 && (
            <span className="inline-flex items-center gap-1" title={t.engagementComments}>
              <MessageCircle className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-300" aria-hidden="true" />
              {article.commentsCount}
              <span className="sr-only"> {t.engagementComments}</span>
            </span>
          )}
        </span>
      </Link>
    </li>
  );
};

/** Moving line of stories with a real discussion at the source. */
export const DiscussionTicker: React.FC<{ stories: NewsItem[]; onSelectArticle: (article: NewsItem) => void }> = ({ stories, onSelectArticle }) => {
  const { t, isMotionOn } = useBilingual();
  const [isPaused, setIsPaused] = useState(false);
  if (stories.length < MIN_STORIES) return null;

  const items = stories.map((article) => <TickerItem key={article.id} article={article} onSelectArticle={onSelectArticle} />);
  const listClass = 'flex shrink-0 items-center divide-x divide-line';

  return (
    <section aria-label={t.homeDiscussing} className="mt-4 flex items-center overflow-hidden border-y border-line sm:mt-5">
      <h2 className="flex shrink-0 items-center gap-2 pr-3 text-sm font-bold text-body sm:pr-4">
        <MessagesSquare className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
        <span className="max-sm:sr-only">{t.homeDiscussing}</span>
      </h2>
      {/* Without motion the line becomes a normal scrollable row. */}
      <div className={`min-w-0 flex-1 scrollbar-none motion-reduce:overflow-x-auto ${isMotionOn ? 'overflow-hidden' : 'overflow-x-auto'}`}>
        <div className="anim-marquee flex" style={{ animationDuration: `${stories.length * SECONDS_PER_STORY}s`, animationPlayState: isPaused ? 'paused' : undefined }}>
          <ul className={listClass}>{items}</ul>
          <ul className={`${listClass} border-l border-line motion-reduce:hidden ${isMotionOn ? '' : 'hidden'}`} aria-hidden="true" inert>
            {items}
          </ul>
        </div>
      </div>
      {isMotionOn && (
        <button
          type="button"
          onClick={() => setIsPaused((prev) => !prev)}
          className={`${iconButton} ml-1 shrink-0 motion-reduce:hidden`}
          aria-label={isPaused ? t.homeTickerPlay : t.homeTickerPause}
          title={isPaused ? t.homeTickerPlay : t.homeTickerPause}
        >
          {isPaused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
        </button>
      )}
    </section>
  );
};
