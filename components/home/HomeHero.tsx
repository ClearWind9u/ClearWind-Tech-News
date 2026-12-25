'use client';

import React from 'react';
import Link from 'next/link';
import type { NewsItem } from '@/types/news';
import type { UseDailyBriefingReturn } from '@/lib/speech_synthesizer';
import { useBilingual } from '../BilingualContext';
import { ArticleMedia } from '../ArticleMedia';
import { CardActions } from './CardActions';
import { GreetingPanel } from './GreetingPanel';
import { CategoryBadge, StoryMeta } from './StoryMeta';
import { cardLink } from './styles';
import { useStory } from './useStory';

interface HomeHeroProps {
  /** Briefing stories, most important first. */
  stories: NewsItem[];
  recentCount: number;
  readToday: number;
  player: UseDailyBriefingReturn;
  onPlay: () => void;
  onSelectArticle: (article: NewsItem) => void;
  onListen: (article: NewsItem) => void;
  queueIds: string[];
  onToggleAudioQueue: (article: NewsItem) => void;
}

type StoryProps = Pick<HomeHeroProps, 'onSelectArticle' | 'onListen' | 'queueIds' | 'onToggleAudioQueue'> & { article: NewsItem };

const LeadStory: React.FC<StoryProps> = ({ article, onSelectArticle, onListen, queueIds, onToggleAudioQueue }) => {
  const { title, lead, linkProps } = useStory(article, onSelectArticle);
  return (
    <article className="lift group relative flex h-full flex-col rounded-lg border border-line bg-surface hover:border-line-strong">
      {/* From lg up the picture takes whatever height the right column leaves. */}
      <div className="relative lg:min-h-[260px] lg:flex-1">
        <ArticleMedia
          src={article.thumbnailUrl}
          category={article.category}
          seed={article.id}
          width={1200}
          priority
          className="aspect-[2/1] rounded-t-[15px] lg:absolute lg:inset-0 lg:aspect-auto"
        />
        <CategoryBadge category={article.category} className="absolute bottom-3 left-3 rounded-pill bg-surface px-3 py-1.5 sm:bottom-4 sm:left-5" />
      </div>
      <div className="flex flex-col px-4 pb-2 pt-4 sm:px-5 sm:pt-5">
        <h2 className="text-balance text-2xl font-extrabold leading-[1.18] tracking-[-0.025em] text-body transition-colors group-hover:text-emerald-700 dark:group-hover:text-emerald-300 sm:text-[2rem] xl:text-[2.375rem]">
          <Link {...linkProps} className={cardLink}>
            {title}
          </Link>
        </h2>
        {lead && <p className="mt-3 line-clamp-3 max-w-[68ch] text-[15px] leading-relaxed text-muted">{lead}</p>}
        <div className="-mr-2 mt-auto flex items-center justify-between gap-2 pt-2">
          <StoryMeta article={article} />
          <CardActions article={article} onListen={onListen} isInAudioQueue={queueIds.includes(article.id)} onToggleAudioQueue={onToggleAudioQueue} />
        </div>
      </div>
    </article>
  );
};

const SecondStory: React.FC<StoryProps> = ({ article, onSelectArticle, onListen, queueIds, onToggleAudioQueue }) => {
  const { title, linkProps } = useStory(article, onSelectArticle);
  return (
    <article className="lift group relative flex h-full gap-3 rounded-lg border border-line bg-surface p-2.5 hover:border-line-strong sm:gap-4">
      <ArticleMedia
        src={article.thumbnailUrl}
        category={article.category}
        seed={article.id}
        width={360}
        priority
        className="min-h-[88px] w-28 rounded-xs sm:w-36"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <CategoryBadge category={article.category} className="mt-1" />
        <h3 className="mt-1 text-[15px] font-bold leading-snug text-body transition-colors group-hover:text-emerald-700 dark:group-hover:text-emerald-300 sm:text-base">
          <Link {...linkProps} className={`line-clamp-3 ${cardLink}`}>
            {title}
          </Link>
        </h3>
        <div className="mt-auto flex items-center justify-between gap-2">
          <StoryMeta article={article} showReadTime={false} />
          <CardActions article={article} onListen={onListen} isInAudioQueue={queueIds.includes(article.id)} onToggleAudioQueue={onToggleAudioQueue} overlay isTight />
        </div>
      </div>
    </article>
  );
};

/** Front page opener: greeting with Sáo, the lead story and the two other briefing stories. */
export const HomeHero: React.FC<HomeHeroProps> = ({ stories, recentCount, readToday, player, onPlay, ...storyProps }) => {
  const { t } = useBilingual();
  const [lead, ...others] = stories;
  if (!lead) return null;

  return (
    <section aria-label={t.dailyBriefingTitle} className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-5">
      <div className="lg:col-span-5 lg:col-start-8 lg:row-start-1">
        <GreetingPanel recentCount={recentCount} readToday={readToday} player={player} onPlay={onPlay} />
      </div>
      <div className="lg:col-span-7 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <LeadStory article={lead} {...storyProps} />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:grid-cols-1">
        {others.map((article) => (
          <SecondStory key={article.id} article={article} {...storyProps} />
        ))}
      </div>
    </section>
  );
};
