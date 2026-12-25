'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { NewsItem } from '@/types/news';

const STORAGE_KEY = 'clearwind_audio_queue';

function store(ids: string[]) {
  try {
    if (ids.length > 0) localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private browsing: the queue still works until the page closes.
  }
}

/** Stories the reader picked to hear one after another; kept in localStorage. */
export function useAudioQueue(articles: readonly NewsItem[]) {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
      if (Array.isArray(parsed)) setIds(parsed.filter((id): id is string => typeof id === 'string'));
    } catch {
      // Unreadable value: start with an empty queue.
    }
  }, []);

  const toggle = useCallback((article: NewsItem) => {
    setIds((prev) => {
      const next = prev.includes(article.id) ? prev.filter((id) => id !== article.id) : [...prev, article.id];
      store(next);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setIds([]);
    store([]);
  }, []);

  const queue = useMemo(
    () => ids.map((id) => articles.find((a) => a.id === id)).filter((a): a is NewsItem => Boolean(a)),
    [ids, articles]
  );

  return { queueIds: ids, queue, toggleQueue: toggle, clearQueue: clear };
}
