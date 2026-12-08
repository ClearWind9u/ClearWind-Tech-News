'use client';

import React, { useMemo, useRef } from 'react';
import { NewsItem, formatRelativeTime } from '../types/news';
import { enrichBookmarkEntries, BookmarkEntry } from '../lib/bookmarks';
import { useBilingual } from './BilingualContext';
import { useDialogFocus } from '../lib/use_dialog_focus';
import { X, Bookmark, Trash2, ArrowUpRight } from 'lucide-react';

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
  const { lang, t, bookmarkEntries, toggleBookmark, clearBookmarks } = useBilingual();

  const articlesById = useMemo(() => new Map(allArticles.map((a) => [a.id, a])), [allArticles]);
  const entries = useMemo(
    () => enrichBookmarkEntries(bookmarkEntries, allArticles).slice().reverse(), // newest first
    [bookmarkEntries, allArticles]
  );

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useDialogFocus(isOpen, panelRef, closeButtonRef);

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
  };

  const handleClearAll = () => {
    if (window.confirm(t.confirmClearBookmarks)) clearBookmarks();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="bookmark-drawer-title">
      <div className="absolute inset-0 bg-slate-900/50 dark:bg-black/60" onClick={onClose} aria-hidden="true" />

      <div className="fixed inset-y-0 right-0 flex w-full max-w-md">
        <div ref={panelRef} className="flex w-full flex-col border-l border-line bg-surface shadow-xl">
          <header className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-line">
            <div>
              <h2 id="bookmark-drawer-title" className="text-base font-bold text-body">
                {t.bookmarks}
              </h2>
              <p className="text-xs text-muted">
                {entries.length} {t.savedCount}
              </p>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400"
              aria-label={t.close}
            >
              <X className="w-5 h-5" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
            {entries.length === 0 ? (
              <div className="py-16 text-center">
                <Bookmark className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                <p className="text-sm text-slate-600 dark:text-slate-300">{t.noBookmarks}</p>
              </div>
            ) : (
              <ul className="space-y-2">
                {entries.map((entry) => {
                  const isLoaded = articlesById.has(entry.id);
                  // `||` on purpose: an empty translated title must fall back to the other language.
                  const title = (lang === 'vi' ? entry.title_vi : entry.title_en) || entry.title_vi || entry.title_en;
                  const canOpen = isLoaded || Boolean(entry.url);
                  return (
                    <li
                      key={entry.id}
                      className="flex items-start gap-2 rounded-xl border border-line hover:border-slate-300 dark:hover:border-white/20 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => handleOpen(entry)}
                        disabled={!canOpen}
                        className="flex-1 min-w-0 text-left p-3 rounded-xl disabled:cursor-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400"
                      >
                        <span className="block text-sm font-semibold text-body line-clamp-2 leading-snug">
                          {title ?? t.bookmarkGone}
                        </span>
                        <span className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
                          {entry.sourceName && <span>{entry.sourceName}</span>}
                          {entry.publishedAt && <span>· {formatRelativeTime(entry.publishedAt, lang)}</span>}
                          {!isLoaded && canOpen && (
                            <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                              · {t.openOriginal}
                              <ArrowUpRight className="w-3 h-3" />
                            </span>
                          )}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(entry)}
                        className="m-1.5 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-500"
                        aria-label={t.removeBookmark}
                        title={t.removeBookmark}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {entries.length > 0 && (
            <footer className="px-4 sm:px-6 py-4 border-t border-line">
              <button
                type="button"
                onClick={handleClearAll}
                className="w-full py-2.5 text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 border border-rose-500/20 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-500"
              >
                {t.clearAll}
              </button>
            </footer>
          )}
        </div>
      </div>
    </div>
  );
};
