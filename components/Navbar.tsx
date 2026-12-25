'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bookmark, Headphones, Keyboard, Moon, MoreVertical, Search, Sun, Wind, type LucideIcon } from 'lucide-react';
import { useBilingual } from './BilingualContext';
import { focusRing, iconButton } from './home/styles';

interface NavbarProps {
  /** Logo click: back to the plain front page without a reload. */
  onGoHome: () => void;
  onOpenSearch: () => void;
  onOpenBookmarks: () => void;
  onToggleBriefing: () => void;
  isBriefingPlaying: boolean;
  onOpenShortcuts: () => void;
}

interface MenuItem {
  label: string;
  Icon: LucideIcon;
  onClick: () => void;
  /** Set for on/off items. */
  isOn?: boolean;
  className?: string;
}

/** Rarely used switches, out of the way of reading. */
const MoreMenu: React.FC<{ onOpenShortcuts: () => void }> = ({ onOpenShortcuts }) => {
  const { t, isDark, toggleTheme, isMotionOn, toggleMotion } = useBilingual();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [isOpen]);

  const items: MenuItem[] = [
    { label: t.themeToggle, Icon: isDark ? Sun : Moon, onClick: toggleTheme, className: 'sm:hidden' },
    { label: isMotionOn ? t.motionOff : t.motionOn, Icon: Wind, onClick: toggleMotion, isOn: isMotionOn },
    {
      label: t.shortcuts,
      Icon: Keyboard,
      onClick: () => {
        setIsOpen(false);
        buttonRef.current?.focus(); // the dialog returns focus here when it closes
        onOpenShortcuts();
      },
    },
  ];

  return (
    <div
      ref={rootRef}
      className="relative"
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setIsOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !isOpen) return;
        e.stopPropagation();
        setIsOpen(false);
        buttonRef.current?.focus();
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="more-menu"
        className={`${iconButton} ${isOpen ? 'bg-surface-hover text-body' : ''}`}
        aria-label={t.homeMenu}
        title={t.homeMenu}
      >
        <MoreVertical className="h-5 w-5" aria-hidden="true" />
      </button>
      {isOpen && (
        <div id="more-menu" className="panel-in absolute right-0 top-full mt-2 w-64 rounded-lg border border-line-strong bg-surface p-1.5 shadow-xl">
          {items.map(({ label, Icon, onClick, isOn, className = '' }) => (
            <button
              key={Icon === Wind ? 'motion' : label}
              type="button"
              onClick={onClick}
              className={`press flex min-h-[44px] w-full items-center gap-3 rounded-sm px-3 text-left text-sm font-medium text-body hover:bg-surface-hover ${focusRing} ${className}`}
            >
              <Icon className={`h-[18px] w-[18px] ${isOn ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted'}`} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const Navbar: React.FC<NavbarProps> = ({ onGoHome, onOpenSearch, onOpenBookmarks, onToggleBriefing, isBriefingPlaying, onOpenShortcuts }) => {
  const { lang, setLang, t, bookmarks, isDark, toggleTheme } = useBilingual();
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

  const otherLang = lang === 'vi' ? 'en' : 'vi';

  return (
    <header className="sticky top-0 z-40 w-full bg-canvas">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-1 px-4 sm:gap-2 sm:px-6 lg:px-8">
        <Link
          href="/"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            onGoHome();
          }}
          aria-label={`ClearWind, ${t.backHome}`}
          className={`press group flex min-h-[44px] min-w-[40px] shrink-0 items-center gap-2.5 rounded-xs ${focusRing}`}
        >
          <img src="/icon.svg" alt="" width={36} height={36} className="h-9 w-9 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:-rotate-6" />
          <span className="hidden text-xl font-extrabold tracking-[-0.035em] text-body sm:inline">ClearWind</span>
        </Link>

        <button
          type="button"
          onClick={onOpenSearch}
          className={`press group mx-1 flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-pill border border-line bg-surface px-4 text-left text-sm text-muted hover:border-emerald-600 dark:hover:border-emerald-400 sm:mx-4 lg:mx-8 ${focusRing}`}
        >
          <Search className="h-4 w-4 shrink-0 text-emerald-700 transition-transform duration-300 ease-out group-hover:-rotate-12 group-hover:scale-110 dark:text-emerald-400" aria-hidden="true" />
          <span className="flex-1 truncate">{t.searchPlaceholder}</span>
          <kbd className="hidden rounded-[6px] border border-line-strong px-1.5 py-0.5 font-mono text-[11px] md:block">{shortcutHint}</kbd>
        </button>

        <button
          type="button"
          onClick={onToggleBriefing}
          className={`${iconButton} hidden gap-2 text-sm font-medium sm:inline-flex lg:px-3 ${isBriefingPlaying ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
          aria-label={t.homeListenTop}
          title={`${t.homeListenTop} (P)`}
        >
          <Headphones className="h-[18px] w-[18px]" aria-hidden="true" />
          <span className="hidden lg:inline">{t.homeListenTop}</span>
        </button>
        <button
          type="button"
          onClick={() => setLang(otherLang)}
          className={`${iconButton} text-sm font-bold uppercase`}
          aria-label={t.homeSwitchLang}
          title={`${t.homeSwitchLang} (L)`}
        >
          <span key={lang} className="pop">{lang}</span>
        </button>
        <button
          type="button"
          onClick={onOpenBookmarks}
          className={`${iconButton} relative`}
          aria-label={bookmarks.length > 0 ? `${t.bookmarks} (${bookmarks.length})` : t.bookmarks}
          title={`${t.bookmarks} (B)`}
        >
          <Bookmark className="h-[18px] w-[18px]" aria-hidden="true" />
          {bookmarks.length > 0 && (
            <span key={bookmarks.length} className="pop absolute right-0 top-0 min-w-[18px] rounded-full bg-emerald-700 px-1 text-center text-[11px] font-bold leading-[18px] text-white tabular-nums" aria-hidden="true">
              {bookmarks.length}
            </span>
          )}
        </button>
        <button type="button" onClick={toggleTheme} className={`${iconButton} hidden sm:inline-flex`} aria-label={t.themeToggle} title={`${t.themeToggle} (T)`}>
          {isDark ? <Sun key="sun" className="pop h-[18px] w-[18px]" aria-hidden="true" /> : <Moon key="moon" className="pop h-[18px] w-[18px]" aria-hidden="true" />}
        </button>
        <MoreMenu onOpenShortcuts={onOpenShortcuts} />
      </div>
    </header>
  );
};
