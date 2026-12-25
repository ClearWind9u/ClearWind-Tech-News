'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { NewsItem, formatRelativeTime } from '../types/news';
import { useBilingual } from './BilingualContext';
import { useCategoryName } from './home/StoryMeta';
import { getCategoryVisual } from '../lib/category_visuals';
import { formatPublishedAt } from '../lib/reader_text';
import { recordUserAction, getRelatedArticles } from '../lib/user_interest_tracker';
import { useDialogFocus } from '../lib/use_dialog_focus';
import { Cover } from './reader/Cover';
import { ListenControls, ListenPanel } from './reader/Listen';
import { ReaderActions } from './reader/ReaderActions';
import { StoryLinks } from './reader/StoryLinks';
import { Takeaways } from './reader/Takeaways';
import { useArticleReader } from './reader/useArticleReader';
import { backdrop, iconButton, primaryButton } from './reader/styles';
import { X, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';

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
  const { lang, t } = useBilingual();
  const categoryName = useCategoryName();
  const reader = useArticleReader(article);
  const { title, summary, speech, startSpeech, toggleSpeech, toggleSave } = reader;
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  useDialogFocus(Boolean(article), panelRef, closeButtonRef);

  const relatedArticles = useMemo(
    () => (article ? getRelatedArticles(article, allArticles, 3) : []),
    [article, allArticles]
  );

  // Scroll back to the top and record the read whenever a different article is shown.
  useEffect(() => {
    if (!article) return;
    panelRef.current?.scrollTo({ top: 0 });
    recordUserAction(article, 'read');
  }, [article]);

  // Opened through a card's "listen" button: start reading right away.
  useEffect(() => {
    if (!autoPlayAudio) return;
    const timer = setTimeout(startSpeech, 150);
    return () => clearTimeout(timer);
  }, [autoPlayAudio, startSpeech]);

  const close = () => {
    speech.stop();
    onClose();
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
        toggleSave();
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

  const { icon: CategoryIcon, tone, tint } = getCategoryVisual(article.category);
  const position = currentIndex >= 0 && totalArticles > 0 ? `${currentIndex + 1} / ${totalArticles}` : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center sm:p-6">
      <div className={backdrop} onClick={close} aria-hidden="true" />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reader-title"
        tabIndex={-1}
        onTouchStart={(e) => (touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={handleTouchEnd}
        className="panel-in relative z-10 flex h-full w-full flex-col overflow-y-auto overscroll-contain bg-surface outline-none sm:max-h-[50rem] sm:max-w-5xl sm:rounded-xl sm:border sm:border-line sm:shadow-xl"
      >
        <header className="sticky top-0 z-10 flex items-center gap-1 border-b border-line bg-surface py-2 pl-4 pr-2 sm:pl-6 sm:pr-4">
          <p className={`mr-auto flex min-w-0 items-center gap-2 text-sm font-semibold ${tone}`}>
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xs ${tint}`}>
              <CategoryIcon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="truncate">{categoryName(article.category)}</span>
          </p>
          {position && <span className="px-2 whitespace-nowrap text-sm text-muted tabular-nums">{position}</span>}
          <button type="button" onClick={onPrev} disabled={!hasPrev} className={iconButton} aria-label={t.prevStory} title={`${t.prevStory} (K)`}>
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={onNext} disabled={!hasNext} className={iconButton} aria-label={t.nextStory} title={`${t.nextStory} (J)`}>
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
          <button ref={closeButtonRef} type="button" onClick={close} className={iconButton} aria-label={t.close} title={`${t.close} (Esc)`}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        {/* Keyed by story so moving to the next one replays the entrance. */}
        <article key={article.id} className="grid flex-1 content-start gap-x-10 gap-y-6 px-4 py-5 sm:px-6 sm:py-6 lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:grid-rows-[auto_1fr]">
          <Cover article={article} width={720} priority className="reveal aspect-[2/1] w-full rounded-lg lg:col-start-2 lg:row-start-1 lg:aspect-[16/10]" />

          <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <h2 id="reader-title" className="text-balance font-display text-2xl font-extrabold leading-[1.25] text-body sm:text-[1.75rem] sm:leading-[1.25]">
              {title}
            </h2>
            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
              <span className="font-semibold text-body">{article.sourceName}</span>
              <time dateTime={article.publishedAt} title={formatPublishedAt(article.publishedAt, lang)}>
                {formatRelativeTime(article.publishedAt, lang)}
              </time>
              <span>
                {article.readTimeMinutes} {t.readTime}
              </span>
              {article.authorName && article.authorName !== article.sourceName && <span>{article.authorName}</span>}
            </p>

            <section aria-labelledby="reader-summary" className="mt-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 id="reader-summary" className="font-display text-lg font-bold text-body">
                  {summary.length} {t.readerKeyPoints}
                </h3>
                <div className="lg:hidden">
                  <ListenControls reader={reader} />
                </div>
              </div>
              <Takeaways points={summary} activeIndex={speech.isPlaying ? speech.currentTakeawayIndex : null} size="dialog" />
            </section>

            {article.tags.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-x-3 gap-y-1 border-t border-line pt-4 text-sm text-muted" aria-label={t.techTags}>
                {article.tags.map((tag) => (
                  <li key={tag}>#{tag}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="min-w-0 lg:col-start-2 lg:row-start-2">
            <div className="mb-6 hidden lg:block">
              <ListenPanel reader={reader} />
            </div>
            {relatedArticles.length > 0 && (
              <section aria-labelledby="reader-related">
                <h3 id="reader-related" className="mb-2 font-display text-base font-bold text-body">
                  {t.relatedArticles}
                </h3>
                <StoryLinks stories={relatedArticles} onSelect={onSelectArticle} />
              </section>
            )}
          </div>
        </article>

        <footer className="sticky bottom-0 flex items-center gap-1 border-t border-line bg-surface px-2 py-2.5 sm:px-4">
          <ReaderActions reader={reader} />
          <a href={article.url} target="_blank" rel="noopener noreferrer" className={`${primaryButton} group ml-auto mr-2`}>
            {t.openOriginal}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
          </a>
        </footer>
      </div>
    </div>
  );
};
