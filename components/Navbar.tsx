'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bookmark, Search } from 'lucide-react';
import { useBilingual } from './BilingualContext';
import { container, focusRing, iconButton } from './home/styles';
import { LanguageButton, ThemeButton } from './PreferenceButtons';
import { usePopOnIncrease } from './usePopOnIncrease';

interface NavbarProps {
  /** Logo click: back to the plain front page without a reload. */
  onGoHome: () => void;
  onOpenSearch: () => void;
  onOpenBookmarks: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onGoHome, onOpenSearch, onOpenBookmarks }) => {
  const { t, bookmarks } = useBilingual();
  const pop = usePopOnIncrease(bookmarks.length);
  const [shortcutHint, setShortcutHint] = useState('Ctrl K');

  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcutHint('⌘K');
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenSearch();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onOpenSearch]);

  return (
    <header className="sticky top-0 z-40 bg-canvas">
      <div className={`${container} flex h-14 items-center`}>
        <Link
          href="/"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            onGoHome();
          }}
          aria-label={`ClearWind, ${t.backHome}`}
          className={`flex h-11 min-w-[44px] shrink-0 items-center gap-2 rounded ${focusRing}`}
        >
          <img src="/icon.svg" alt="" width={32} height={32} className="h-8 w-8" />
          <span className="hidden text-lg font-extrabold sm:inline">ClearWind</span>
        </Link>

        <button
          type="button"
          onClick={onOpenSearch}
          className={`mx-2 flex h-11 min-w-0 flex-1 items-center gap-2 rounded border border-line-strong bg-surface px-3 text-left text-sm text-muted hover:border-muted sm:ml-8 sm:mr-auto sm:max-w-md ${focusRing}`}
        >
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1 truncate">{t.searchPlaceholder}</span>
          <kbd className="hidden font-sans text-xs md:block">{shortcutHint}</kbd>
        </button>

        <LanguageButton />
        <button
          type="button"
          onClick={onOpenBookmarks}
          className={`${iconButton} relative`}
          aria-label={bookmarks.length > 0 ? `${t.bookmarks} ${bookmarks.length}` : t.bookmarks}
          title={t.bookmarks}
        >
          <Bookmark className="h-5 w-5" aria-hidden="true" />
          {bookmarks.length > 0 && (
            <span key={bookmarks.length} className={`absolute right-0.5 top-0.5 min-w-[18px] rounded-pill bg-emerald-700 px-1 text-center text-xs font-semibold text-white tabular-nums ![animation-duration:200ms] ${pop}`} aria-hidden="true">
              {bookmarks.length}
            </span>
          )}
        </button>
        <div className="-mr-3">
          <ThemeButton />
        </div>
      </div>
    </header>
  );
};
