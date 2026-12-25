'use client';

import React, { useRef, useState } from 'react';
import { NewsItem, getCategoryLabel } from '../types/news';
import { useBilingual } from './BilingualContext';
import { UseDailyBriefingReturn } from '../lib/speech_synthesizer';
import { useDialogFocus } from '../lib/use_dialog_focus';
import { Mascot } from './brand/Mascot';
import { WindLines } from './brand/WindLines';
import { Cover } from './reader/Cover';
import { Takeaways } from './reader/Takeaways';
import { backdrop, focusRing, iconButton } from './reader/styles';
import { ArrowRight, Play, Pause, SkipBack, SkipForward, X, ChevronUp, ChevronDown } from 'lucide-react';

interface DailyBriefingPlayerProps {
  articles: NewsItem[];
  player: UseDailyBriefingReturn;
  isOpen: boolean;
  onClose: () => void;
  onOpenArticleDetail?: (article: NewsItem) => void;
}

const playButton = `press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-pill bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-400 dark:text-emerald-950 dark:hover:bg-emerald-300 ${focusRing}`;

/** Docked mini player while a playlist is active, expandable into the full playlist view. */
export const DailyBriefingPlayer: React.FC<DailyBriefingPlayerProps> = ({
  articles,
  player,
  isOpen,
  onClose,
  onOpenArticleDetail,
}) => {
  const { lang, t } = useBilingual();
  const [isExpanded, setIsExpanded] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const collapseButtonRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(isOpen && isExpanded, panelRef, collapseButtonRef);

  const playlist = player.playlistArticles.length > 0 ? player.playlistArticles : articles;
  if (!isOpen || playlist.length === 0) return null;

  const current = playlist[player.currentStoryIndex] ?? playlist[0];
  const titleOf = (a: NewsItem) => (lang === 'vi' ? a.title_vi : a.title_en) || a.title_vi;
  const takeaways = lang === 'vi' ? current.summary_vi : current.summary_en;
  const isSpeaking = player.isPlaying && !player.isPaused;
  const isFirst = player.currentStoryIndex === 0;
  const isLast = player.currentStoryIndex >= playlist.length - 1;
  const position = `${player.currentStoryIndex + 1}/${playlist.length}`;
  // Stories finished plus the share of the current one already read (headline, then each point).
  const spokenShare = player.isPlaying ? ((player.currentTakeawayIndex ?? -1) + 1) / (takeaways.length + 1) : 0;
  const progress = Math.min(1, (player.currentStoryIndex + spokenShare) / playlist.length);
  const progressBar = (
    <div className="h-1 bg-emerald-500/15" aria-hidden="true">
      <div className="h-full origin-left bg-emerald-600 transition-transform duration-700 ease-out dark:bg-emerald-400" style={{ transform: `scaleX(${progress})` }} />
    </div>
  );

  const togglePlay = () => {
    if (!player.isPlaying) player.startBriefing(player.currentStoryIndex);
    else if (player.isPaused) player.resume();
    else player.pause();
  };
  const stopAndClose = () => {
    player.stop();
    setIsExpanded(false);
    onClose();
  };

  const controls = (
    <>
      <button type="button" onClick={player.prevStory} disabled={isFirst} className={iconButton} aria-label={t.prevStory} title={t.prevStory}>
        <SkipBack className="h-4 w-4" aria-hidden="true" />
      </button>
      <button type="button" onClick={togglePlay} className={playButton} aria-label={isSpeaking ? t.pauseAudio : t.playBriefing}>
        {isSpeaking ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
      </button>
      <button type="button" onClick={player.nextStory} disabled={isLast} className={iconButton} aria-label={t.nextStory} title={t.nextStory}>
        <SkipForward className="h-4 w-4" aria-hidden="true" />
      </button>
    </>
  );

  if (isExpanded) {
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" onKeyDown={(e) => {
          if (e.key !== 'Escape') return;
          e.stopPropagation(); // collapse only; the page-level Esc handler must not also act
          setIsExpanded(false);
        }}
      >
        <div className={backdrop} onClick={() => setIsExpanded(false)} aria-hidden="true" />
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="player-title"
          className="panel-in relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-xl border border-line bg-surface shadow-xl sm:rounded-xl"
        >
          <header className="relative overflow-hidden bg-emerald-500/10">
            <div className="absolute inset-x-0 bottom-0 h-12">
              <WindLines />
            </div>
            <div className="relative flex items-center gap-3 py-3 pl-4 pr-2 sm:pl-5">
              <Mascot interactive mood={isSpeaking ? 'listening' : 'idle'} size={52} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <h2 id="player-title" className="truncate font-display text-lg font-bold text-body">
                  {player.playlistTitle || t.morningBriefing}
                </h2>
                <p className="text-sm text-muted tabular-nums">
                  {t.storyCounter} {position}
                </p>
              </div>
              <button ref={collapseButtonRef} type="button" onClick={() => setIsExpanded(false)} className={iconButton} aria-label={t.briefingCollapse} title={t.briefingCollapse}>
                <ChevronDown className="h-5 w-5" aria-hidden="true" />
              </button>
              <button type="button" onClick={stopAndClose} className={iconButton} aria-label={t.closeBriefing} title={t.closeBriefing}>
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {progressBar}
          </header>

          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-5">
            <section key={current.id} aria-live="polite">
              <p className="mb-1.5 text-sm text-muted">
                <span className="font-semibold text-body">{current.sourceName}</span> · {getCategoryLabel(current.category, lang)}
              </p>
              <h3 className="mb-4 text-balance font-display text-xl font-bold leading-snug text-body">{titleOf(current)}</h3>
              <Takeaways points={takeaways} activeIndex={player.isPlaying ? player.currentTakeawayIndex : null} size="compact" />
              {onOpenArticleDetail && (
                <button
                  type="button"
                  onClick={() => {
                    setIsExpanded(false);
                    onOpenArticleDetail(current);
                  }}
                  className={`group mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-sm text-sm font-semibold text-emerald-700 hover:underline underline-offset-4 dark:text-emerald-400 ${focusRing}`}
                >
                  {t.readArticle}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </button>
              )}
            </section>

            <h3 id="player-queue" className="mb-2 mt-5 border-t border-line pt-5 text-sm font-semibold text-body">
              {t.readerPlaylist}
            </h3>
            <ol aria-labelledby="player-queue" className="space-y-1">
              {playlist.map((article, index) => {
                const isCurrent = index === player.currentStoryIndex;
                return (
                  <li key={article.id} className={`flex items-center rounded-md ${isCurrent ? 'bg-emerald-500/10' : ''}`}>
                    <button
                      type="button"
                      onClick={() => player.jumpToStory(index)}
                      aria-current={isCurrent ? 'true' : undefined}
                      className={`group flex min-w-0 flex-1 items-center gap-3 rounded-md p-2 text-left text-sm leading-snug ${focusRing} ${isCurrent ? 'font-semibold text-body' : 'text-muted hover:text-body'}`}
                    >
                      <Cover article={article} width={240} className="h-11 w-16 shrink-0 rounded-xs" />
                      <span className="line-clamp-2">{titleOf(article)}</span>
                    </button>
                    {player.playlistArticles.length > 1 && (
                      <button type="button" onClick={() => player.removeFromPlaylist(article.id)} className={iconButton} aria-label={`${t.removeFromQueue}: ${titleOf(article)}`} title={t.removeFromQueue}>
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          <footer className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t border-line px-3 py-2.5 sm:px-4">
            <button type="button" onClick={player.cyclePlaybackRate} className={`${iconButton} justify-self-start px-2 text-sm font-semibold tabular-nums`} aria-label={`${t.audioSpeed} ${player.playbackRate}x`} title={t.audioSpeed}>
              {player.playbackRate}x
            </button>
            <div className="flex items-center gap-2">{controls}</div>
            <span className="justify-self-end pr-2 text-sm text-muted tabular-nums">{position}</span>
          </footer>
        </div>
      </div>
    );
  }

  return (
    <div className="panel-in fixed inset-x-3 bottom-3 z-40 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[28rem]" role="region" aria-label={t.morningBriefing}>
      <div className="overflow-hidden rounded-lg border border-line-strong bg-surface shadow-xl">
        {progressBar}
        <div className="flex items-center gap-0.5 p-1.5 pl-2">
          <button type="button" onClick={() => setIsExpanded(true)} className={`flex min-h-[48px] min-w-0 flex-1 items-center gap-2.5 rounded-sm text-left ${focusRing}`} aria-label={`${t.expandPlaylist}: ${titleOf(current)}`}>
            <Mascot mood={isSpeaking ? 'listening' : 'idle'} size={32} className="ml-1 shrink-0" />
            <span className="min-w-0">
              <span className="block truncate text-xs text-muted tabular-nums">
                {position} · {player.playlistTitle || t.morningBriefing}
              </span>
              <span className="block truncate text-sm font-semibold text-body">{titleOf(current)}</span>
            </span>
          </button>
          {/* Phones have no room for "previous" next to the title; it stays in the full view. */}
          <div className="flex shrink-0 items-center gap-0.5 max-sm:[&>button:first-child]:hidden">{controls}</div>
          <button type="button" onClick={() => setIsExpanded(true)} className={`${iconButton} hidden sm:inline-flex`} aria-label={t.expandPlaylist} title={t.expandPlaylist}>
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={stopAndClose} className={iconButton} aria-label={t.closeBriefing} title={t.closeBriefing}>
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
