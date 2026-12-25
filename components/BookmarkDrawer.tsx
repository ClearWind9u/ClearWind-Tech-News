'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NewsItem, formatRelativeTime } from '../types/news';
import { enrichBookmarkEntries, BookmarkEntry } from '../lib/bookmarks';
import { useBilingual } from './BilingualContext';
import { useDialogFocus } from '../lib/use_dialog_focus';
import { Mascot } from './brand/Mascot';
import { WindLines } from './brand/WindLines';
import { Cover } from './reader/Cover';
import { backdrop, dangerButton, focusRing, iconButton, primaryButton, secondaryButton } from './reader/styles';
import { X, ArrowUpRight, BookmarkX, Check, Newspaper, Trash2 } from 'lucide-react';

interface BookmarkDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  allArticles: NewsItem[];
  onSelectArticle: (article: NewsItem) => void;
}

export const BookmarkDrawer: React.FC<BookmarkDrawerProps> = ({
  isOpen,
  onClose,
  allArticles,
  onSelectArticle,
}) => {
  const { lang, t, bookmarkEntries, toggleBookmark, clearBookmarks, isRead } = useBilingual();
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  const articlesById = useMemo(() => new Map(allArticles.map((a) => [a.id, a])), [allArticles]);
  const entries = useMemo(
    () => enrichBookmarkEntries(bookmarkEntries, allArticles).slice().reverse(), // newest first
    [bookmarkEntries, allArticles]
  );
  const readCount = entries.filter((entry) => isRead(entry.id)).length;

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const keepButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useDialogFocus(isOpen, panelRef, closeButtonRef);

  useEffect(() => {
    if (!isOpen) setIsConfirmingClear(false);
  }, [isOpen]);
  // The safe answer gets the focus.
  useEffect(() => {
    if (isConfirmingClear) keepButtonRef.current?.focus();
  }, [isConfirmingClear]);

  if (!isOpen) return null;

  const handleOpen = (entry: BookmarkEntry) => {
    const loaded = articlesById.get(entry.id);
    if (loaded) {
      onSelectArticle(loaded);
      onClose();
    } else if (entry.url) {
      window.open(entry.url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleRemove = (entry: BookmarkEntry) => {
    toggleBookmark({
      id: entry.id,
      title_vi: entry.title_vi ?? '',
      title_en: entry.title_en ?? '',
      url: entry.url ?? '',
      sourceName: entry.sourceName ?? '',
      publishedAt: entry.publishedAt ?? '',
    });
    closeButtonRef.current?.focus(); // the pressed button is about to disappear
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation(); // the page-level Esc handler must not also act
        if (isConfirmingClear) {
          setIsConfirmingClear(false);
          closeButtonRef.current?.focus();
        } else onClose();
      }}
    >
      <div className={backdrop} onClick={onClose} aria-hidden="true" />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bookmark-drawer-title"
        className="drawer-in absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-line bg-surface shadow-xl"
      >
        <header className="border-b border-line px-4 pb-4 pt-3 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="bookmark-drawer-title" className="font-display text-xl font-bold text-body">
              {t.bookmarks}
            </h2>
            <button ref={closeButtonRef} type="button" onClick={onClose} className={`${iconButton} -mr-2`} aria-label={t.close} title={`${t.close} (Esc)`}>
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          {entries.length > 0 && (
            <>
              <p className="text-sm text-muted tabular-nums">
                {entries.length} {t.savedCount}, {readCount} {t.readerReadCount}
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-pill bg-emerald-500/15" aria-hidden="true">
                <div className="h-full origin-left rounded-pill bg-emerald-600 transition-transform duration-500 dark:bg-emerald-400" style={{ transform: `scaleX(${readCount / entries.length})` }} />
              </div>
            </>
          )}
        </header>

        {entries.length === 0 ? (
          <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-8 pb-16 text-center">
            <div className="absolute inset-x-0 top-1/4 h-40">
              <WindLines />
            </div>
            <Mascot interactive mood="reading" size={128} className="relative mb-6" />
            <h3 className="font-display text-lg font-bold text-body">{t.readerEmptyTitle}</h3>
            <p className="mt-2 max-w-xs text-balance text-sm leading-relaxed text-muted">{t.readerEmptyBody}</p>
            <button type="button" onClick={onClose} className={`${primaryButton} mt-6`}>
              {t.readerEmptyAction}
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto overscroll-contain px-2 sm:px-4">
              {entries.map((entry, index) => {
                const loaded = articlesById.get(entry.id);
                // `||` on purpose: an empty translated title must fall back to the other language.
                const title = (lang === 'vi' ? entry.title_vi : entry.title_en) || entry.title_vi || entry.title_en;
                const canOpen = Boolean(loaded ?? entry.url);
                const isDone = isRead(entry.id);
                return (
                  <li key={entry.id} className="reveal flex items-center gap-1 py-1.5" style={{ '--i': index } as React.CSSProperties}>
                    <button
                      type="button"
                      onClick={() => handleOpen(entry)}
                      disabled={!canOpen}
                      className={`group flex min-w-0 flex-1 items-start gap-3 rounded-md p-2 text-left transition-colors enabled:hover:bg-surface-hover disabled:cursor-default ${focusRing}`}
                    >
                      {loaded ? (
                        <Cover article={loaded} width={240} className="h-16 w-24 shrink-0 rounded-sm" />
                      ) : (
                        <span className="flex h-16 w-24 shrink-0 items-center justify-center rounded-sm bg-subtle text-faint">
                          <Newspaper className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className={`line-clamp-2 text-sm font-semibold leading-snug ${isDone ? 'text-muted' : 'text-body'}`}>{title ?? t.bookmarkGone}</span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
                          {entry.sourceName && <span>{entry.sourceName}</span>}
                          {entry.publishedAt && <span>{formatRelativeTime(entry.publishedAt, lang)}</span>}
                          {isDone && (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                              <Check className="h-3 w-3" aria-hidden="true" />
                              {t.readerRead}
                            </span>
                          )}
                          {!loaded && canOpen && (
                            <span className="inline-flex items-center gap-0.5 font-medium text-emerald-700 dark:text-emerald-400">
                              {t.openOriginal}
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                    <button type="button" onClick={() => handleRemove(entry)} className={iconButton} aria-label={`${t.removeBookmark}: ${title ?? t.bookmarkGone}`} title={t.removeBookmark}>
                      <BookmarkX className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>

            <footer className="border-t border-line px-4 py-3 sm:px-6">
              {isConfirmingClear ? (
                <div role="alertdialog" aria-label={t.readerClearConfirm}>
                  <p className="mb-3 text-sm text-body">{t.readerClearConfirm}</p>
                  <div className="flex gap-2">
                    <button ref={keepButtonRef} type="button" onClick={() => { setIsConfirmingClear(false); closeButtonRef.current?.focus(); }} className={`${secondaryButton} flex-1`}>
                      {t.readerCancel}
                    </button>
                    <button type="button" onClick={() => { clearBookmarks(); setIsConfirmingClear(false); closeButtonRef.current?.focus(); }} className={`${dangerButton} flex-1`}>
                      {t.readerClearYes}
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setIsConfirmingClear(true)} className={`${iconButton} w-full gap-2 text-sm font-medium text-rose-700 dark:text-rose-400`}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {t.clearAll}
                </button>
              )}
            </footer>
          </>
        )}
      </div>
    </div>
  );
};
