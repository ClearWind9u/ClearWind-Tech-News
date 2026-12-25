'use client';

import React from 'react';
import { RotateCcw } from 'lucide-react';
import type { NewsItem } from '@/types/news';
import type { MultiSourceInfo } from '@/lib/trend_clustering';
import { useBilingual } from '../BilingualContext';
import { Mascot } from '../brand/Mascot';
import { NewsCard } from '../NewsCard';
import { NewsRowCompact } from '../NewsRowCompact';
import { primaryButton } from './styles';

interface FeedListProps {
  stories: NewsItem[];
  /** Changes when another list is shown, so the entrance plays again. */
  listKey: string;
  isLoading: boolean;
  focusedIndex: number;
  convergence: Map<string, MultiSourceInfo>;
  queueIds: string[];
  onToggleAudioQueue: (article: NewsItem) => void;
  onSelectArticle: (article: NewsItem) => void;
  onListen: (article: NewsItem) => void;
  onReset: () => void;
}

/** One page of stories: tiles or lines, or an explanation when there are none. */
export const FeedList: React.FC<FeedListProps> = ({
  stories, listKey, isLoading, focusedIndex, convergence, queueIds, onToggleAudioQueue, onSelectArticle, onListen, onReset,
}) => {
  const { t, viewMode } = useBilingual();

  if (stories.length === 0) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 py-10 text-center" role="status">
        <Mascot mood={isLoading ? 'searching' : 'lost'} size={96} />
        {isLoading ? (
          <p className="text-sm text-muted">{t.homeLoadingStories}</p>
        ) : (
          <>
            <div>
              <h3 className="text-xl font-extrabold text-body">{t.noResults}</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{t.noResultsHint}</p>
            </div>
            <button type="button" onClick={onReset} className={primaryButton}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {t.resetFilters}
            </button>
          </>
        )}
      </div>
    );
  }

  const isGrid = viewMode === 'grid';
  const Item = isGrid ? NewsCard : NewsRowCompact;
  return (
    <div key={`${viewMode}-${listKey}`} className={isGrid ? 'grid grid-cols-1 sm:grid-cols-2 sm:gap-5' : 'divide-y divide-line'}>
      {stories.map((article, index) => (
        <Item
          key={article.id}
          article={article}
          index={index}
          {...(isGrid && index === 0 ? { feature: true } : {})}
          isFocused={focusedIndex === index}
          onSelectArticle={onSelectArticle}
          onListen={onListen}
          multiSourceInfo={convergence.get(article.id)}
          isInAudioQueue={queueIds.includes(article.id)}
          onToggleAudioQueue={onToggleAudioQueue}
        />
      ))}
    </div>
  );
};
