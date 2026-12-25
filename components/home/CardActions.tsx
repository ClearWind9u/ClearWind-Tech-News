'use client';

import React from 'react';
import { Bookmark, Check, Headphones, ListPlus } from 'lucide-react';
import type { NewsItem } from '@/types/news';
import { useBilingual } from '../BilingualContext';
import { iconButton } from './styles';

interface CardActionsProps {
  article: NewsItem;
  onListen: (article: NewsItem) => void;
  isInAudioQueue: boolean;
  onToggleAudioQueue: (article: NewsItem) => void;
  /** Lay listen/queue over the meta line on hover instead of reserving room for them (narrow cards). */
  overlay?: boolean;
  /** No queue button on phones, where the meta line would lose its text. */
  isTight?: boolean;
}

const active = 'text-emerald-700 dark:text-emerald-400';

/** Save is always there. Listen and queue appear on hover or keyboard focus; touch screens always show them. */
export const CardActions: React.FC<CardActionsProps> = ({ article, onListen, isInAudioQueue, onToggleAudioQueue, overlay = false, isTight = false }) => {
  const { t, toggleBookmark, isBookmarked } = useBilingual();
  const saved = isBookmarked(article.id);

  return (
    <div className="relative z-10 flex shrink-0 items-center">
      <div
        className={`flex items-center transition-[opacity,transform] duration-200 [@media(hover:hover)]:translate-x-1 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:translate-x-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:translate-x-0 [@media(hover:hover)]:group-hover:opacity-100 ${
          overlay ? '[@media(hover:hover)]:absolute [@media(hover:hover)]:right-full [@media(hover:hover)]:bg-surface [@media(hover:hover)]:pl-2' : ''
        }`}
      >
        <button type="button" onClick={() => onListen(article)} className={iconButton} aria-label={t.listenSummary} title={t.listenSummary}>
          <Headphones className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onToggleAudioQueue(article)}
          className={`${iconButton} ${isTight ? 'max-sm:hidden' : ''} ${isInAudioQueue ? active : ''}`}
          aria-pressed={isInAudioQueue}
          aria-label={t.addToQueue}
          title={isInAudioQueue ? t.removeFromQueue : t.addToQueue}
        >
          {isInAudioQueue ? <Check className="pop h-4 w-4" aria-hidden="true" /> : <ListPlus className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
      <button
        type="button"
        onClick={() => toggleBookmark(article)}
        className={`${iconButton} ${saved ? active : ''}`}
        aria-pressed={saved}
        aria-label={t.saveArticle}
        title={saved ? t.removeBookmark : t.saveArticle}
      >
        <Bookmark key={String(saved)} className={`h-4 w-4 ${saved ? 'pop fill-current' : ''}`} aria-hidden="true" />
      </button>
    </div>
  );
};
