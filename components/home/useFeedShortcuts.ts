'use client';

import { useEffect, useRef } from 'react';
import type { NewsItem } from '@/types/news';

interface FeedShortcuts {
  articles: NewsItem[];
  /** Search or the saved list is open: feed keys are off. */
  isPanelOpen: boolean;
  onClosePanel: () => void;
  onSave: (article: NewsItem) => void;
}

/** Header and tab bar, which cover the top of the page. */
const STICKY_HEIGHT = 100;

/**
 * J/K move the keyboard focus from headline to headline, so Enter, screen readers and the focus ring work as
 * for any link. B saves and O opens the original of the focused story.
 */
export function useFeedShortcuts(shortcuts: FeedShortcuts) {
  const latest = useRef(shortcuts);
  useEffect(() => {
    latest.current = shortcuts;
  });

  useEffect(() => {
    const move = (step: 1 | -1) => {
      const links = Array.from(document.querySelectorAll<HTMLElement>('main [data-story]'));
      const current = links.indexOf(document.activeElement as HTMLElement);
      const next = current >= 0 ? current + step : links.findIndex((link) => link.getBoundingClientRect().top > STICKY_HEIGHT);
      const link = links[next];
      if (!link) return;
      link.focus({ preventScroll: true });
      link.closest('article')?.scrollIntoView({ block: 'nearest' });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const { articles, isPanelOpen, onClosePanel, onSave } = latest.current;
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      // Leave browser/OS shortcuts (Ctrl+K, Cmd+O…) alone.
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isPanelOpen) {
        if (e.key === 'Escape') onClosePanel(); // focus was outside the dialog, which handles its own keys
        return;
      }

      const story = articles.find((a) => a.id === target?.dataset.story);
      switch (e.key.toLowerCase()) {
        case 'j': return move(1);
        case 'k': return move(-1);
        case 'b': return story && onSave(story);
        case 'o': return story && void window.open(story.url, '_blank', 'noopener,noreferrer');
        case 'escape': return target?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
