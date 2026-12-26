'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import { enrichBookmarkEntries, type BookmarkEntry } from '../lib/bookmarks';
import { useDialogFocus } from '../lib/use_dialog_focus';
import { formatRelativeTime, type NewsItem } from '../types/news';
import { useBilingual } from './BilingualContext';
import { Mascot } from './brand/Mascot';
import { FeedNotice, type FeedStatus } from './home/FeedNotice';
import { focusRing, iconButton } from './home/styles';
import { backdrop, dangerButton, secondaryButton } from './reader/styles';

interface BookmarkDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  allArticles: NewsItem[];
  status: FeedStatus;
  onRetry: () => void;
}

export const BookmarkDrawer: React.FC<BookmarkDrawerProps> = ({ isOpen, onClose, allArticles, status, onRetry }) => {
  const { lang, t, bookmarkEntries, toggleBookmark, clearBookmarks } = useBilingual();
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  const loadedIds = useMemo(() => new Set(allArticles.map((a) => a.id)), [allArticles]);
  const entries = useMemo(
    () => enrichBookmarkEntries(bookmarkEntries, allArticles).slice().reverse(), // newest first
    [bookmarkEntries, allArticles]
  );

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

  const stopConfirming = () => {
    setIsConfirmingClear(false);
    closeButtonRef.current?.focus();
  };

  const remove = (entry: BookmarkEntry) => {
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

  const renderStory = (entry: BookmarkEntry) => {
    // `||` on purpose: an empty translated title must fall back to the other language.
    const title = (lang === 'vi' ? entry.title_vi : entry.title_en) || entry.title_vi || entry.title_en || (status === 'ready' ? t.bookmarkGone : t.bookmarks);
    const linkClass = `block text-sm font-semibold hover:text-accent rounded ${focusRing}`;
    const isLoaded = loadedIds.has(entry.id);
    // Snapshots come from localStorage, so only web addresses may become a link.
    const sourceUrl = !isLoaded && entry.url && /^https?:\/\//i.test(entry.url) ? entry.url : undefined;
    const meta = [
      entry.sourceName,
      entry.publishedAt && formatRelativeTime(entry.publishedAt, lang),
      sourceUrl && t.openOriginal,
    ].filter(Boolean);
    return (
      <li key={entry.id} className="flex items-start gap-2 py-3">
        <div className="min-w-0 flex-1">
          {isLoaded ? (
            <Link href={`/article/${entry.id}`} onClick={onClose} className={linkClass}>
              {title}
            </Link>
          ) : sourceUrl ? (
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
              {title}
            </a>
          ) : (
            <p className="text-sm text-muted">{title}</p>
          )}
          {meta.length > 0 && <p className="mt-1 text-xs text-muted">{meta.join(' · ')}</p>}
        </div>
        <button type="button" onClick={() => remove(entry)} className={`${iconButton} -mr-3 -mt-2.5`} aria-label={`${t.removeBookmark}: ${title}`} title={t.removeBookmark}>
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </li>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation(); // the page-level Esc handler must not also act
        if (isConfirmingClear) stopConfirming();
        else onClose();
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
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line pl-4 pr-1 sm:h-16 sm:pl-6 sm:pr-3">
          <h2 id="bookmark-drawer-title" className="text-lg font-extrabold text-body">
            {t.bookmarks}
          </h2>
          {entries.length > 0 && <span className="text-sm tabular-nums text-muted">{entries.length}</span>}
          <button ref={closeButtonRef} type="button" onClick={onClose} className={`${iconButton} ml-auto`} aria-label={t.close} title={`${t.close} (Esc)`}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        {entries.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 pb-16 text-center">
            <Mascot className="tilt mb-6" />
            <h3 className="text-lg font-extrabold text-body">{t.readerEmptyTitle}</h3>
            <p className="mt-2 max-w-xs text-sm text-muted">{t.readerEmptyBody}</p>
          </div>
        ) : (
          <>
            <FeedNotice status={status} onRetry={onRetry} />
            <ul className="flex-1 divide-y divide-line overflow-y-auto overscroll-contain px-4 sm:px-6">{entries.map(renderStory)}</ul>

            <footer className="border-t border-line px-4 py-3 sm:px-6">
              {isConfirmingClear ? (
                <div role="group" aria-label={t.readerClearConfirm}>
                  <p className="mb-3 text-sm text-body">{t.readerClearConfirm}</p>
                  <div className="flex gap-2">
                    <button ref={keepButtonRef} type="button" onClick={stopConfirming} className={`${secondaryButton} flex-1`}>
                      {t.readerCancel}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearBookmarks();
                        stopConfirming();
                      }}
                      className={`${dangerButton} flex-1`}
                    >
                      {t.readerClearYes}
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setIsConfirmingClear(true)} className={`min-h-[44px] rounded text-sm font-semibold text-rose-700 underline-offset-4 hover:underline dark:text-rose-400 ${focusRing}`}>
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
