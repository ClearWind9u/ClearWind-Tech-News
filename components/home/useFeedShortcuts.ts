'use client';

import { useEffect, useRef } from 'react';
import type { NewsItem } from '@/types/news';

interface FeedShortcuts {
  /** Stories on the current page, in reading order. */
  stories: NewsItem[];
  focusedIndex: number;
  setFocusedIndex: (index: number) => void;
  /** Search has its own keyboard handling. */
  isSearchOpen: boolean;
  /** Reader, saved list or shortcut list is open: feed keys are off. */
  isPanelOpen: boolean;
  onEscape: () => void;
  onOpen: (article: NewsItem) => void;
  onListen: (article: NewsItem) => void;
  onSave: (article: NewsItem) => void;
  onOpenSaved: () => void;
  onToggleBriefing: () => void;
  onToggleView: () => void;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onShowHelp: () => void;
}

/** Keyboard shortcuts of the feed; the list shown to readers is in ShortcutsModal. */
export function useFeedShortcuts(shortcuts: FeedShortcuts) {
  const latest = useRef(shortcuts);
  useEffect(() => {
    latest.current = shortcuts;
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const s = latest.current;
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      // Leave browser/OS shortcuts (Ctrl+K, Cmd+L, …) alone.
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // Space/Enter on a focused button or link must activate that control, not a feed shortcut.
      if ((e.key === ' ' || e.key === 'Enter') && target?.closest('button,a,[contenteditable]')) return;
      // Dialogs with their own keyboard handling take over while open.
      if (s.isSearchOpen || target?.closest('[role="dialog"]')) return;

      if (e.key === 'Escape') {
        s.onEscape();
        return;
      }
      if (s.isPanelOpen) return;

      const focused = s.focusedIndex >= 0 ? s.stories[s.focusedIndex] : undefined;
      const run = (action: () => void) => {
        e.preventDefault();
        action();
      };

      switch (e.key.length === 1 ? e.key.toLowerCase() : e.key) {
        case '?': return run(s.onShowHelp);
        case 'ArrowDown':
          if (!focused) return;
        // falls through: arrows move the selection once there is one
        case 'j': return run(() => s.setFocusedIndex(Math.min(s.focusedIndex + 1, s.stories.length - 1)));
        case 'ArrowUp':
          if (!focused) return;
        // falls through
        case 'k': return run(() => s.setFocusedIndex(Math.min(Math.max(s.focusedIndex - 1, 0), s.stories.length - 1)));
        // Space only acts on a selected story; otherwise it keeps scrolling the page.
        case ' ': return focused && run(() => s.onListen(focused));
        case 'Enter': return focused && run(() => s.onOpen(focused));
        case 'b': return run(() => (focused ? s.onSave(focused) : s.onOpenSaved()));
        case 'o': return focused && run(() => window.open(focused.url, '_blank', 'noopener,noreferrer'));
        case 'p': return run(s.onToggleBriefing);
        case 'v': return run(s.onToggleView);
        case 'l': return run(s.onToggleLang);
        case 't': return run(s.onToggleTheme);
        case '[': return run(s.onPrevPage);
        case ']': return run(s.onNextPage);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
