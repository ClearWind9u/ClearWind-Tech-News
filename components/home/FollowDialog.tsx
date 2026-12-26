'use client';

import React, { useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { NewsItem } from '@/types/news';
import { MAX_TOPICS, toggleMutedSource, toggleTopic, type Follows } from '@/lib/follows';
import { followableTopics, topicKey } from '@/lib/topics';
import { useDialogFocus } from '@/lib/use_dialog_focus';
import { useBilingual } from '../BilingualContext';
import { backdrop } from '../reader/styles';
import { Chip } from '../search/FilterPanel';
import { FeedNotice, type FeedStatus } from './FeedNotice';
import { iconButton, primaryButton } from './styles';

interface FollowDialogProps {
  onClose: () => void;
  articles: NewsItem[];
  status: FeedStatus;
  onRetry: () => void;
  /** Every choice is saved at once. */
  onChange: (follows: Follows) => void;
  /** Stories the Following feed has with the current choices. */
  storyCount: number;
}

/** Choose the topics to follow and the sources to hide. */
export const FollowDialog: React.FC<FollowDialogProps> = ({ onClose, articles, status, onRetry, onChange, storyCount }) => {
  const { t, follows } = useBilingual();
  const [isFull, setIsFull] = useState(false);
  /** Choices at opening stay listed after they are switched off, even when the feed no longer has them. */
  const [atOpening] = useState(follows);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(true, panelRef, closeButtonRef);

  // Part of the feed would offer too few topics, in an order that changes once the rest arrives.
  const isReady = status === 'ready';
  const topics = useMemo(() => {
    const popular = isReady ? followableTopics(articles.map((a) => a.tags)) : [];
    const popularKeys = new Set(popular.map(topicKey));
    return [...atOpening.topics.filter((topic) => !popularKeys.has(topicKey(topic))), ...popular];
  }, [articles, isReady, atOpening]);
  const sources = useMemo(() => {
    const perSource = new Map(atOpening.mutedSources.map((source) => [source, 0]));
    if (isReady) for (const { sourceName } of articles) perSource.set(sourceName, (perSource.get(sourceName) ?? 0) + 1);
    return Array.from(perSource).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([source]) => source);
  }, [articles, isReady, atOpening]);

  const followedKeys = new Set(follows.topics.map(topicKey));
  const changeTopic = (topic: string) => {
    const next = toggleTopic(follows, topic);
    setIsFull(next === null);
    if (next) onChange(next);
  };

  const doneLabel =
    follows.topics.length === 0 || storyCount === 0 ? t.homeFollowDone
    : storyCount === 1 ? t.searchShowInFeedOne
    : t.searchShowInFeed.replace('{n}', String(storyCount));

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation(); // the page-level Esc handler must not also act
        onClose();
      }}
    >
      <div className={backdrop} onClick={onClose} aria-hidden="true" />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="follow-dialog-title"
        className="drawer-in absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-line bg-surface shadow-xl"
      >
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line pl-4 pr-1 sm:h-16 sm:pl-6 sm:pr-3">
          <h2 id="follow-dialog-title" className="text-lg font-extrabold text-body">{t.homeFollowing}</h2>
          <button ref={closeButtonRef} type="button" onClick={onClose} className={`${iconButton} ml-auto`} aria-label={t.close} title={`${t.close} (Esc)`}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <FeedNotice status={status} onRetry={onRetry} />
        <div className="flex-1 space-y-8 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
          <section aria-labelledby="follow-topics">
            <div className="flex items-baseline justify-between gap-3">
              <h3 id="follow-topics" className="text-sm font-semibold text-body">{t.homeFollowTopics}</h3>
              <span className="text-xs tabular-nums text-muted">{follows.topics.length}/{MAX_TOPICS}</span>
            </div>
            <p className="mb-2 text-xs text-muted">{t.homeFollowTopicsHint}</p>
            <div role="group" aria-labelledby="follow-topics" className="-mx-2.5 flex flex-wrap gap-1">
              {topics.map((topic) => (
                <Chip key={topic} label={topic} isActive={followedKeys.has(topicKey(topic))} onClick={() => changeTopic(topic)} className="!min-h-[44px] min-w-[44px] justify-center" />
              ))}
            </div>
          </section>

          <section aria-labelledby="mute-sources">
            <h3 id="mute-sources" className="text-sm font-semibold text-body">{t.homeMuteSources}</h3>
            <p className="mb-2 text-xs text-muted">{t.homeMuteSourcesHint}</p>
            <div role="group" aria-labelledby="mute-sources" className="-mx-2.5 flex flex-wrap gap-1">
              {sources.map((source) => (
                <Chip key={source} label={source} isActive={follows.mutedSources.includes(source)} onClick={() => onChange(toggleMutedSource(follows, source))} className="!min-h-[44px] min-w-[44px] justify-center" />
              ))}
            </div>
          </section>
        </div>

        <footer className="border-t border-line px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
          <p role="alert" className="mb-3 text-sm text-body empty:hidden">{isFull && t.homeFollowFull.replace('{n}', String(MAX_TOPICS))}</p>
          <button type="button" onClick={onClose} className={`${primaryButton} w-full tabular-nums`}>{doneLabel}</button>
        </footer>
      </div>
    </div>
  );
};
