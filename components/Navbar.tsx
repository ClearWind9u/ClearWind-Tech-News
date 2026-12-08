'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useBilingual } from './BilingualContext';
import { Search, Bookmark, Sun, Moon, Headphones, Keyboard } from 'lucide-react';

interface NavbarProps {
  onOpenSearch: () => void;
  onOpenBookmarks: () => void;
  savedCount?: number;
  onOpenBriefing?: () => void;
  isBriefingPlaying?: boolean;
  onOpenShortcuts?: () => void;
}

const iconButton =
  'relative inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-muted hover:text-body hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400';

export const Navbar: React.FC<NavbarProps> = ({
  onOpenSearch,
  onOpenBookmarks,
  savedCount,
  onOpenBriefing,
  isBriefingPlaying,
  onOpenShortcuts,
}) => {
  const { lang, setLang, t, bookmarks, isDark, toggleTheme } = useBilingual();
  const [shortcutHint, setShortcutHint] = useState('Ctrl K');

  const displayBookmarksCount = typeof savedCount === 'number' ? savedCount : bookmarks.length;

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
    <header className="sticky top-0 z-40 w-full border-b border-line bg-canvas">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400">
          <img src="/icon.svg" alt="" className="h-7 w-7" />
          <span className="hidden text-base font-bold tracking-tight text-body min-[400px]:inline">ClearWind</span>
        </Link>

        <button
          type="button"
          onClick={onOpenSearch}
          className="ml-2 hidden h-9 max-w-sm flex-1 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-left text-sm text-faint hover:border-line-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400 sm:flex"
        >
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1 truncate">{t.searchPlaceholder}</span>
          <kbd className="rounded border border-line px-1.5 font-mono text-[11px]">{shortcutHint}</kbd>
        </button>

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <button type="button" onClick={onOpenSearch} className={`${iconButton} sm:hidden`} aria-label={t.searchPlaceholder}>
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>

          {onOpenBriefing && (
            <button
              type="button"
              onClick={onOpenBriefing}
              className={`${iconButton} hidden gap-1.5 sm:inline-flex md:px-2.5 ${isBriefingPlaying ? 'text-emerald-600 dark:text-emerald-400' : ''}`}
              aria-label={t.morningBriefing}
              title={`${t.morningBriefing} (P)`}
            >
              <Headphones className="h-4 w-4" aria-hidden="true" />
              <span className="hidden text-sm md:inline">{t.morningBriefing}</span>
            </button>
          )}

          <div className="mx-1 inline-flex rounded-lg border border-line p-0.5" role="group" aria-label={t.language}>
            {(['vi', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                aria-pressed={lang === code}
                lang={code}
                title={code === 'vi' ? 'Tiếng Việt' : 'English'}
                className={`min-h-[36px] rounded-md px-2 text-xs font-semibold uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400 ${
                  lang === code ? 'bg-surface-hover text-body' : 'text-faint hover:text-body'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          <button type="button" onClick={onOpenBookmarks} className={iconButton} aria-label={t.bookmarks} title={t.bookmarks}>
            <Bookmark className="h-4 w-4" aria-hidden="true" />
            {displayBookmarksCount > 0 && (
              <span className="absolute right-1 top-1 min-w-[16px] rounded-full bg-emerald-700 px-1 text-[10px] font-semibold leading-4 text-white tabular-nums">
                {displayBookmarksCount}
              </span>
            )}
          </button>

          {onOpenShortcuts && (
            <button
              type="button"
              onClick={onOpenShortcuts}
              className={`${iconButton} hidden md:inline-flex`}
              aria-label={t.shortcuts}
              title={`${t.shortcuts} (?)`}
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <button type="button" onClick={toggleTheme} className={iconButton} aria-label={t.themeToggle} title={t.themeToggle}>
            {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
};
