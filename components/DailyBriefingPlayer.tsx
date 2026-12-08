'use client';

import React, { useRef, useState } from 'react';
import { NewsItem, getCategoryLabel } from '../types/news';
import { useBilingual } from './BilingualContext';
import { UseDailyBriefingReturn } from '../lib/speech_synthesizer';
import { useDialogFocus } from '../lib/use_dialog_focus';
import { Play, Pause, SkipBack, SkipForward, X, ChevronUp, ChevronDown } from 'lucide-react';

interface DailyBriefingPlayerProps {
  articles: NewsItem[];
  player: UseDailyBriefingReturn;
  isOpen: boolean;
  onClose: () => void;
  onOpenArticleDetail?: (article: NewsItem) => void;
}

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400';
const iconButton = `inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-muted hover:text-body hover:bg-surface-hover disabled:opacity-30 disabled:pointer-events-none ${focusRing}`;
const playButton = `inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-full bg-body px-3 text-sm font-medium text-canvas hover:opacity-90 ${focusRing}`;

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
        <div className="absolute inset-0 bg-slate-900/50 dark:bg-black/60" onClick={() => setIsExpanded(false)} aria-hidden="true" />
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="player-title"
          className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-xl sm:rounded-2xl"
        >
          <header className="flex items-center gap-2 border-b border-line px-4 py-2 sm:px-5">
            <div className="min-w-0 flex-1">
              <h2 id="player-title" className="truncate text-sm font-semibold text-body">
                {player.playlistTitle || t.morningBriefing}
              </h2>
              <p className="text-xs text-faint tabular-nums">
                {t.storyCounter} {position}
              </p>
            </div>
            <button ref={collapseButtonRef} type="button" onClick={() => setIsExpanded(false)} className={iconButton} aria-label={t.briefingCollapse} title={t.briefingCollapse}>
              <ChevronDown className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={stopAndClose} className={iconButton} aria-label={t.closeBriefing} title={t.closeBriefing}>
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
            <section aria-live="polite" className="mb-5">
              <p className="mb-1 text-xs text-faint">
                {current.sourceName} · {getCategoryLabel(current.category, lang)}
              </p>
              <h3 className="mb-3 text-base font-semibold leading-snug text-body">{titleOf(current)}</h3>
              <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-body marker:text-faint">
                {takeaways.map((point, index) => (
                  <li
                    key={index}
                    className={player.isPlaying && player.currentTakeawayIndex === index ? '-mx-2 rounded-md bg-emerald-500/10 px-2' : undefined}
                  >
                    {point}
                  </li>
                ))}
              </ol>
              {onOpenArticleDetail && (
                <button
                  type="button"
                  onClick={() => {
                    setIsExpanded(false);
                    onOpenArticleDetail(current);
                  }}
                  className={`mt-3 text-sm text-emerald-700 hover:underline underline-offset-2 dark:text-emerald-400 ${focusRing}`}
                >
                  {t.readArticle}
                </button>
              )}
            </section>

            <ol className="divide-y divide-line border-t border-line" aria-label={t.expandPlaylist}>
              {playlist.map((article, index) => {
                const isCurrent = index === player.currentStoryIndex;
                return (
                  <li key={article.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => player.jumpToStory(index)}
                      aria-current={isCurrent ? 'true' : undefined}
                      className={`flex min-h-[44px] flex-1 items-center gap-3 py-2 text-left text-sm ${focusRing} ${
                        isCurrent ? 'font-semibold text-body' : 'text-muted hover:text-body'
                      }`}
                    >
                      <span className="w-5 shrink-0 text-xs text-faint tabular-nums">{index + 1}</span>
                      <span className="line-clamp-2">{titleOf(article)}</span>
                    </button>
                    {player.playlistArticles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => player.removeFromPlaylist(article.id)}
                        className={iconButton}
                        aria-label={`${t.removeFromQueue}: ${titleOf(article)}`}
                        title={t.removeFromQueue}
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          <footer className="flex items-center justify-between gap-2 border-t border-line px-4 py-2 sm:px-5">
            <button
              type="button"
              onClick={player.cyclePlaybackRate}
              className={`${iconButton} px-2 text-xs tabular-nums`}
              aria-label={`${t.audioSpeed} ${player.playbackRate}x`}
              title={t.audioSpeed}
            >
              {player.playbackRate}x
            </button>
            <div className="flex items-center gap-1">{controls}</div>
            <span className="w-10 text-right text-xs text-faint tabular-nums">{position}</span>
          </footer>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-x-3 bottom-3 z-40 sm:inset-x-auto sm:right-6 sm:w-[26rem]" role="region" aria-label={t.morningBriefing}>
      <div className="flex items-center gap-1 rounded-2xl border border-line bg-surface p-1.5 pl-3 shadow-xl">
        <button type="button" onClick={() => setIsExpanded(true)} className={`min-w-0 flex-1 text-left ${focusRing}`} aria-label={t.expandPlaylist}>
          <span className="block truncate text-xs text-faint tabular-nums">
            {player.playlistTitle || t.morningBriefing} · {position}
          </span>
          <span className="block truncate text-sm font-medium text-body">{titleOf(current)}</span>
        </button>
        {controls}
        <button type="button" onClick={() => setIsExpanded(true)} className={`${iconButton} hidden sm:inline-flex`} aria-label={t.expandPlaylist} title={t.expandPlaylist}>
          <ChevronUp className="h-4 w-4" aria-hidden="true" />
        </button>
        <button type="button" onClick={stopAndClose} className={iconButton} aria-label={t.closeBriefing} title={t.closeBriefing}>
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
