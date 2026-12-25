'use client';

import React from 'react';
import Link from 'next/link';
import { Headphones, Trash2, X } from 'lucide-react';
import type { NewsItem } from '@/types/news';
import { useBilingual } from '../BilingualContext';
import { Mascot } from '../brand/Mascot';
import { CategoryBadge, StoryMeta } from './StoryMeta';
import { TopicChips } from './TopicChips';
import { cardLink, iconButton, primaryButton } from './styles';
import { useStory } from './useStory';

interface HomeSidebarProps {
  topStories: NewsItem[];
  onSelectArticle: (article: NewsItem) => void;
  topics: Array<{ tag: string; count: number }>;
  selectedTags: string[];
  onToggleTag: (tag: string) => void;
  queue: NewsItem[];
  isPlaying: boolean;
  onPlayQueue: () => void;
  onRemoveFromQueue: (article: NewsItem) => void;
  onClearQueue: () => void;
}

const heading = 'text-lg font-extrabold tracking-[-0.02em] text-body';

const RankedStory: React.FC<{ article: NewsItem; rank: number; onSelectArticle: (article: NewsItem) => void }> = ({ article, rank, onSelectArticle }) => {
  const { title, read, linkProps } = useStory(article, onSelectArticle);
  return (
    <li className="group relative flex gap-3 rounded-xs py-3">
      <span className="w-8 shrink-0 text-[34px] font-extrabold leading-none tracking-[-0.04em] text-emerald-700 transition-transform duration-300 ease-out group-hover:-translate-y-1 dark:text-emerald-400" aria-hidden="true">
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className={`text-[15px] font-bold leading-snug transition-colors group-hover:text-emerald-700 dark:group-hover:text-emerald-300 ${read ? 'text-muted' : 'text-body'}`}>
          <Link {...linkProps} className={`line-clamp-3 ${cardLink}`}>
            {title}
          </Link>
        </h3>
        <div className="mt-1.5 flex min-w-0 items-center gap-2">
          <CategoryBadge category={article.category} className="shrink-0" />
          <StoryMeta article={article} showReadTime={false} />
        </div>
      </div>
    </li>
  );
};

const QueuedStory: React.FC<{ article: NewsItem; onSelectArticle: (article: NewsItem) => void; onRemove: () => void }> = ({ article, onSelectArticle, onRemove }) => {
  const { t } = useBilingual();
  const { title, linkProps } = useStory(article, onSelectArticle);
  return (
    <li className="panel-in relative flex items-center gap-1 rounded-xs">
      <Link {...linkProps} className={`line-clamp-2 min-w-0 flex-1 py-1 text-sm font-medium leading-snug text-body hover:text-emerald-700 dark:hover:text-emerald-300 ${cardLink}`}>
        {title}
      </Link>
      <button type="button" onClick={onRemove} className={`${iconButton} relative z-10 -mr-2 shrink-0`} aria-label={`${t.removeFromQueue}: ${title}`} title={t.removeFromQueue}>
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </li>
  );
};

/** Beside the feed from lg up; below it on smaller screens, where topics move to a chip row above the feed. */
export const HomeSidebar: React.FC<HomeSidebarProps> = ({
  topStories, onSelectArticle, topics, selectedTags, onToggleTag, queue, isPlaying, onPlayQueue, onRemoveFromQueue, onClearQueue,
}) => {
  const { t } = useBilingual();

  return (
    <aside className="grid content-start gap-8 max-lg:mt-10 max-lg:border-t max-lg:border-line max-lg:pt-6 md:max-lg:grid-cols-2 lg:flex lg:flex-col">
      {topStories.length > 0 && (
        <section aria-labelledby="top-week-title">
          <h2 id="top-week-title" className={heading}>{t.homeTopWeek}</h2>
          <ol className="mt-1 divide-y divide-line">
            {topStories.map((article, i) => (
              <RankedStory key={article.id} article={article} rank={i + 1} onSelectArticle={onSelectArticle} />
            ))}
          </ol>
        </section>
      )}

      {/* Stays in view while the feed scrolls. */}
      <div className="space-y-8 lg:sticky lg:top-36">
        <section aria-labelledby="queue-title" className="overflow-hidden rounded-lg border border-line bg-surface p-4">
          <div className="flex min-h-[40px] items-center justify-between gap-2">
            <h2 id="queue-title" className={heading}>
              {t.customPlaylist}
            </h2>
            {queue.length > 0 && (
              <button type="button" onClick={onClearQueue} className={`${iconButton} -mr-2`} aria-label={t.clearAudioQueue} title={t.clearAudioQueue}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
          {queue.length > 0 ? (
            <>
              <ol className="mt-1 max-h-52 divide-y divide-line overflow-y-auto">
                {queue.map((article) => (
                  <QueuedStory key={article.id} article={article} onSelectArticle={onSelectArticle} onRemove={() => onRemoveFromQueue(article)} />
                ))}
              </ol>
              <button type="button" onClick={onPlayQueue} className={`${primaryButton} mt-3 w-full`}>
                <Headphones className="h-4 w-4" aria-hidden="true" />
                {t.homeQueuePlay} ({queue.length})
              </button>
            </>
          ) : (
            <div className="mt-1 flex items-center gap-4">
              <Mascot mood={isPlaying ? 'listening' : 'idle'} size={56} className="shrink-0" />
              <p className="text-sm leading-relaxed text-muted">{t.homeQueueEmpty}</p>
            </div>
          )}
        </section>

        {topics.length > 0 && (
          <section aria-labelledby="topics-title" className="max-lg:hidden">
            <h2 id="topics-title" className={heading}>{t.techTags}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <TopicChips topics={topics} selected={selectedTags} onToggle={onToggleTag} />
            </div>
          </section>
        )}
      </div>
    </aside>
  );
};
