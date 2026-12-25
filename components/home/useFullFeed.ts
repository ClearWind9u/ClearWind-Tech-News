'use client';

import { useEffect, useState } from 'react';
import { NewsDatabaseSchema, type NewsItem } from '@/types/news';
import { mergeFeeds } from '@/lib/feed';

/** First paint uses the server-selected subset; the full feed replaces it once /api/feed responds. */
export function useFullFeed(initial: NewsItem[]) {
  const [articles, setArticles] = useState(initial);
  const [isFeedComplete, setIsFeedComplete] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/feed', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: { articles?: unknown }) => {
        const parsed = NewsDatabaseSchema.shape.articles.safeParse(data.articles);
        if (parsed.success) setArticles((prev) => mergeFeeds(prev, parsed.data));
        else console.warn('[useFullFeed] /api/feed returned invalid articles; keeping the initial subset');
        setIsFeedComplete(true);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        console.warn('[useFullFeed] Full feed failed to load; showing the initial subset:', err);
        setIsFeedComplete(true);
      });
    return () => controller.abort();
  }, []);

  return { articles, isFeedComplete };
}
