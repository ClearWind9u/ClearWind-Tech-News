'use client';

import React, { useState, useEffect } from 'react';
import {
  NewsItem,
  getCategoryLabel,
  formatRelativeTime,
} from '../types/news';
import { useBilingual } from './BilingualContext';
import { UseDailyBriefingReturn } from '../lib/speech_synthesizer';
import {
  Play,
  Pause,
  ChevronDown,
  ChevronUp,
  Headphones,
} from 'lucide-react';

interface DailyBriefingWidgetProps {
  articles: NewsItem[];
  onSelectArticle: (article: NewsItem) => void;
  onListenArticle?: (article: NewsItem) => void;
  briefingPlayer: UseDailyBriefingReturn;
  /** Called when playback starts, so the player controls become visible. */
  onPlay: () => void;
}

export const DailyBriefingWidget: React.FC<DailyBriefingWidgetProps> = ({
  articles,
  onSelectArticle,
  onListenArticle,
  briefingPlayer,
  onPlay,
}) => {
  const { lang, t } = useBilingual();
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('clearwind_briefing_collapsed');
      // No saved choice: start collapsed on phones so the first feed card is visible without scrolling.
      const collapsed = stored === null ? window.matchMedia('(max-width: 639px)').matches : stored === 'true';
      setIsCollapsed(collapsed);
    } catch {
      // ignore localStorage error in private browsing
    }
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('clearwind_briefing_collapsed', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const top3DailyArticles = articles; // selected by pickDailyBriefing in NewsAppClient

  if (top3DailyArticles.length === 0) return null;

  const isPlayingThis = briefingPlayer.isPlaying && !briefingPlayer.isPaused;

  const handlePlayAll = () => {
    if (briefingPlayer.isPlaying) {
      if (briefingPlayer.isPaused) {
        briefingPlayer.resume();
      } else {
        briefingPlayer.pause();
      }
    } else {
      briefingPlayer.playCustomList(top3DailyArticles, t.dailyBriefingTitle);
      onPlay();
    }
  };

  return (
    <section aria-labelledby="daily-briefing-title" className="mb-8 rounded-2xl border border-line bg-surface">
      <header className="flex items-center gap-3 px-4 py-3 sm:px-5">
        <div className="min-w-0 flex-1">
          <h2 id="daily-briefing-title" className="text-base font-semibold text-body">
            {t.dailyBriefingTitle}
          </h2>
          {!isCollapsed && <p className="hidden text-sm text-muted sm:block">{t.dailyBriefingSubtitle}</p>}
        </div>
        <button
          type="button"
          onClick={handlePlayAll}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-body px-3 text-sm font-medium text-canvas hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400"
        >
          {isPlayingThis ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          {isPlayingThis ? t.pauseAudio : t.playAll3Min}
        </button>
        <button
          type="button"
          onClick={toggleCollapse}
          aria-expanded={!isCollapsed}
          aria-controls="daily-briefing-list"
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-muted hover:text-body hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400"
          aria-label={isCollapsed ? t.briefingExpand : t.briefingCollapse}
          title={isCollapsed ? t.briefingExpand : t.briefingCollapse}
        >
          {isCollapsed ? <ChevronDown className="h-4 w-4" aria-hidden="true" /> : <ChevronUp className="h-4 w-4" aria-hidden="true" />}
        </button>
      </header>

      {!isCollapsed && (
        <ol id="daily-briefing-list" className="divide-y divide-line border-t border-line">
          {top3DailyArticles.map((article, index) => {
            const title = (lang === 'vi' ? article.title_vi : article.title_en) || article.title_vi;
            return (
              <li key={article.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                <span className="w-5 shrink-0 pt-0.5 text-sm font-semibold text-faint tabular-nums" aria-hidden="true">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onSelectArticle(article)}
                    className="min-h-[36px] py-1.5 text-left text-sm font-semibold leading-snug text-body hover:underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400 sm:text-[15px]"
                  >
                    {title}
                  </button>
                  <p className="mt-1 text-xs text-faint">
                    {article.sourceName} · {getCategoryLabel(article.category, lang)} ·{' '}
                    {formatRelativeTime(article.publishedAt, lang)}
                  </p>
                </div>
                {onListenArticle && (
                  <button
                    type="button"
                    onClick={() => onListenArticle(article)}
                    className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg text-muted hover:text-body hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400"
                    aria-label={t.listenSummary}
                    title={t.listenSummary}
                  >
                    <Headphones className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};
