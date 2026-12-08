'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NewsItem, getCategoryLabel } from '../types/news';
import { useBilingual } from './BilingualContext';
import { recordUserAction, getRelatedArticles } from '../lib/user_interest_tracker';
import { useTextToSpeech } from '../lib/speech_synthesizer';
import { useDialogFocus } from '../lib/use_dialog_focus';
import { optimizeThumbnailUrl } from '../lib/thumbnail';
import { X, ExternalLink, Bookmark, Link2, Check, Headphones, Play, Pause, Square, ChevronLeft, ChevronRight } from 'lucide-react';

interface NewsDetailModalProps {
  article: NewsItem | null;
  onClose: () => void;
  allArticles?: NewsItem[];
  onSelectArticle?: (article: NewsItem) => void;
  autoPlayAudio?: boolean;
  currentIndex?: number;
  totalArticles?: number;
  onNext?: () => void;
  onPrev?: () => void;
  hasNext?: boolean;
  hasPrev?: boolean;
}

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400';
const iconButton = `inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-muted hover:text-body hover:bg-surface-hover disabled:opacity-30 disabled:pointer-events-none ${focusRing}`;
const secondaryButton = `inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-line px-3 text-sm text-body hover:bg-surface-hover ${focusRing}`;
/** A horizontal swipe shorter than this is treated as a scroll, not navigation. */
const SWIPE_MIN_PX = 50;

export const NewsDetailModal: React.FC<NewsDetailModalProps> = ({
  article,
  onClose,
  allArticles = [],
  onSelectArticle,
  autoPlayAudio = false,
  currentIndex = -1,
  totalArticles = 0,
  onNext,
  onPrev,
  hasNext = false,
  hasPrev = false,
}) => {
  const { lang, t, toggleBookmark, isBookmarked } = useBilingual();
  const tts = useTextToSpeech(lang);
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  useDialogFocus(Boolean(article), panelRef, closeButtonRef);

  const title = article ? (lang === 'vi' ? article.title_vi : article.title_en) || article.title_vi : '';
  const summary = useMemo(
    () => (article ? (lang === 'vi' ? article.summary_vi : article.summary_en) : []),
    [article, lang]
  );
  const relatedArticles = useMemo(
    () => (article ? getRelatedArticles(article, allArticles, 3) : []),
    [article, allArticles]
  );

  // Scroll back to the top and record the read whenever a different article is shown.
  useEffect(() => {
    if (!article) return;
    panelRef.current?.scrollTo({ top: 0 });
    recordUserAction(article, 'read');
    setCopied(false);
  }, [article]);

  // Stop speech when the article changes or the modal closes. `tts` is recreated each render; only the id matters.
  const { stop: stopSpeech, speak } = tts;
  useEffect(() => () => stopSpeech(), [article?.id, stopSpeech]);

  // Opened through a card's "listen" button: start reading right away.
  useEffect(() => {
    if (!autoPlayAudio || !article) return;
    const timer = setTimeout(() => speak(title, summary, article.sourceName), 150);
    return () => clearTimeout(timer);
  }, [article, autoPlayAudio, speak, title, summary]);

  const close = () => {
    tts.stop();
    onClose();
  };

  const toggleSpeech = () => {
    if (!article) return;
    if (!tts.isPlaying) tts.speak(title, summary, article.sourceName);
    else if (tts.isPaused) tts.resume();
    else tts.pause();
  };

  // Reader shortcuts: j/k or arrows move, b saves, space listens, o opens the original, Esc closes.
  useEffect(() => {
    if (!article) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if ((key === 'j' || e.key === 'ArrowRight') && hasNext) {
        e.preventDefault();
        onNext?.();
      } else if ((key === 'k' || e.key === 'ArrowLeft') && hasPrev) {
        e.preventDefault();
        onPrev?.();
      } else if (key === 'b') {
        e.preventDefault();
        toggleBookmark(article);
        recordUserAction(article, 'bookmark');
      } else if (key === 'o') {
        e.preventDefault();
        window.open(article.url, '_blank', 'noopener,noreferrer');
      } else if (e.key === ' ' && !target?.closest?.('button,a')) {
        e.preventDefault();
        toggleSpeech();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!article) return null;

  const shareUrl = `${window.location.origin}/article/${encodeURIComponent(article.id)}`;

  const handleShare = async () => {
    recordUserAction(article, 'share');
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url: shareUrl });
        return;
      } catch {
        // Share sheet dismissed or unavailable: fall back to copying the link.
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.warn('[NewsDetailModal] Could not copy the link:', error);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.3) return;
    if (dx < 0 && hasNext) onNext?.();
    if (dx > 0 && hasPrev) onPrev?.();
  };

  const locale = lang === 'vi' ? 'vi-VN' : 'en-US';
  const published = new Date(article.publishedAt);
  // Date and time are formatted separately: vi-VN's combined format starts with a lowercase "lúc".
  const publishedLabel = `${published.toLocaleDateString(locale, { dateStyle: 'long' })}, ${published.toLocaleTimeString(locale, { timeStyle: 'short' })}`;
  const saved = isBookmarked(article.id);
  const position = currentIndex >= 0 && totalArticles > 0 ? `${currentIndex + 1} / ${totalArticles}` : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-black/60 sm:p-6">
      <div className="absolute inset-0" onClick={close} aria-hidden="true" />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reader-title"
        tabIndex={-1}
        onTouchStart={(e) => (touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={handleTouchEnd}
        className="relative z-10 flex h-full w-full flex-col overflow-y-auto bg-surface sm:h-auto sm:max-h-[90vh] sm:max-w-2xl sm:rounded-2xl sm:border sm:border-line sm:shadow-xl"
      >
        <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-surface px-4 py-2 sm:px-6">
          <p className="min-w-0 flex-1 truncate text-sm text-muted">
            <span className="font-medium text-body">{article.sourceName}</span>
            <span aria-hidden="true"> · </span>
            {getCategoryLabel(article.category, lang)}
          </p>
          {position && <span className="hidden text-xs text-faint tabular-nums sm:inline">{position}</span>}
          <button type="button" onClick={onPrev} disabled={!hasPrev} className={`${iconButton} hidden sm:inline-flex`} aria-label={t.prevStory} title={`${t.prevStory} (K)`}>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={onNext} disabled={!hasNext} className={`${iconButton} hidden sm:inline-flex`} aria-label={t.nextStory} title={`${t.nextStory} (J)`}>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button ref={closeButtonRef} type="button" onClick={close} className={iconButton} aria-label={t.close} title={`${t.close} (Esc)`}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <article className="flex-1 px-4 py-5 sm:px-6">
          {article.thumbnailUrl && (
            <img
              src={optimizeThumbnailUrl(article.thumbnailUrl, 1200)}
              alt=""
              referrerPolicy="no-referrer"
              className="mb-5 aspect-[16/9] w-full rounded-xl bg-subtle object-cover"
              onError={(e) => (e.currentTarget.style.display = 'none')}
            />
          )}

          <h2 id="reader-title" className="mb-2 text-xl font-bold leading-snug text-body sm:text-2xl">
            {title}
          </h2>
          <p className="mb-6 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
            <time dateTime={article.publishedAt}>{publishedLabel}</time>
            {article.authorName && article.authorName !== article.sourceName && <span>{article.authorName}</span>}
            <span>
              {article.readTimeMinutes} {t.readTime}
            </span>
          </p>

          <section aria-labelledby="reader-summary" className="mb-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 id="reader-summary" className="text-sm font-semibold text-body">
                {t.summaryHeading}
              </h3>
              {tts.isSupported && (
                <div className="flex items-center gap-1">
                  <button type="button" onClick={toggleSpeech} className={secondaryButton}>
                    {!tts.isPlaying ? (
                      <Headphones className="h-4 w-4" aria-hidden="true" />
                    ) : tts.isPaused ? (
                      <Play className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Pause className="h-4 w-4" aria-hidden="true" />
                    )}
                    {!tts.isPlaying ? t.listenSummary : tts.isPaused ? t.resumeAudio : t.pauseAudio}
                  </button>
                  {tts.isPlaying && (
                    <>
                      <button type="button" onClick={tts.stop} className={iconButton} aria-label={t.stopAudio} title={t.stopAudio}>
                        <Square className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={tts.cyclePlaybackRate}
                        className={`${iconButton} px-2 text-xs tabular-nums`}
                        aria-label={`${t.audioSpeed} ${tts.playbackRate}x`}
                        title={t.audioSpeed}
                      >
                        {tts.playbackRate}x
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
            <ol className="list-decimal space-y-3 pl-5 text-[15px] leading-relaxed text-body marker:text-faint sm:text-base">
              {summary.map((point, index) => (
                <li
                  key={index}
                  className={tts.isPlaying && tts.currentTakeawayIndex === index ? 'rounded-md bg-emerald-500/10 -mx-2 px-2' : undefined}
                  aria-current={tts.isPlaying && tts.currentTakeawayIndex === index ? 'true' : undefined}
                >
                  {point}
                </li>
              ))}
            </ol>
          </section>

          {article.tags.length > 0 && (
            <ul className="mb-6 flex flex-wrap gap-1.5" aria-label={t.techTags}>
              {article.tags.map((tag) => (
                <li key={tag} className="rounded-md border border-line px-2 py-0.5 text-xs text-muted">
                  {tag}
                </li>
              ))}
            </ul>
          )}

          {relatedArticles.length > 0 && (
            <section aria-labelledby="reader-related" className="border-t border-line pt-5">
              <h3 id="reader-related" className="mb-2 text-sm font-semibold text-body">
                {t.relatedArticles}
              </h3>
              <ul className="divide-y divide-line">
                {relatedArticles.map((rel) => (
                  <li key={rel.id}>
                    <button
                      type="button"
                      onClick={() => onSelectArticle?.(rel)}
                      className={`block w-full py-2.5 text-left ${focusRing}`}
                    >
                      <span className="block text-sm font-medium leading-snug text-body hover:underline underline-offset-2">
                        {(lang === 'vi' ? rel.title_vi : rel.title_en) || rel.title_vi}
                      </span>
                      <span className="text-xs text-faint">{rel.sourceName}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        <footer className="sticky bottom-0 border-t border-line bg-surface px-4 py-3 sm:px-6">
          {(hasPrev || hasNext) && (
            <div className="mb-2 flex items-center justify-between gap-2 sm:hidden">
              <button type="button" onClick={onPrev} disabled={!hasPrev} className={`${secondaryButton} flex-1 disabled:opacity-30`}>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                {t.prevStory}
              </button>
              {position && <span className="px-2 text-xs text-faint tabular-nums">{position}</span>}
              <button type="button" onClick={onNext} disabled={!hasNext} className={`${secondaryButton} flex-1 disabled:opacity-30`}>
                {t.nextStory}
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                toggleBookmark(article);
                recordUserAction(article, 'bookmark');
              }}
              aria-pressed={saved}
              className={`${secondaryButton} ${saved ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
            >
              <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">{saved ? t.removeBookmark : t.saveArticle}</span>
              <span className="sr-only sm:hidden">{saved ? t.removeBookmark : t.saveArticle}</span>
            </button>
            <button type="button" onClick={handleShare} className={secondaryButton}>
              {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Link2 className="h-4 w-4" aria-hidden="true" />}
              <span className="hidden sm:inline">{copied ? t.copied : t.share}</span>
              <span className="sr-only sm:hidden">{copied ? t.copied : t.share}</span>
            </button>
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`ml-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 ${focusRing}`}
            >
              {t.openOriginal}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
};
