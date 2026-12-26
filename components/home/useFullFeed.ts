'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { NewsDatabaseSchema, type NewsItem } from '@/types/news';
import { mergeFeeds } from '@/lib/feed';
import type { FeedStatus } from './FeedNotice';

const FullFeedSchema = z.object({
  articles: NewsDatabaseSchema.shape.articles,
  /** Missing in responses cached before this field existed. */
  groups: z.array(z.array(z.string())).optional().catch(undefined),
});
type FullFeed = z.infer<typeof FullFeedSchema>;

/** Kept for the whole visit, so coming Back from an article shows the same page at once. */
let cachedFeed: FullFeed | null = null;
let cachedAt = 0;
/** An older copy is still shown at once, and replaced in the background. */
const MAX_AGE_MS = 10 * 60_000;
let pendingFeed: Promise<FullFeed> | null = null;

async function fetchFeed(): Promise<FullFeed> {
  const res = await fetch('/api/feed');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return FullFeedSchema.parse(await res.json());
}

function loadFeed(): Promise<FullFeed> {
  pendingFeed ??= fetchFeed()
    .then((feed) => {
      cachedAt = Date.now();
      return (cachedFeed = feed);
    })
    .finally(() => {
      pendingFeed = null; // the next request asks again
    });
  return pendingFeed;
}

/** The stories of the first paint, or every story while `isNeeded`. */
export function useFullFeed(initialArticles: NewsItem[], initialGroups: string[][], isNeeded: boolean) {
  const [feed, setFeed] = useState(cachedFeed);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!isNeeded || hasFailed || (feed && Date.now() - cachedAt < MAX_AGE_MS)) return;
    let isCurrent = true;
    loadFeed().then(
      (loaded) => isCurrent && setFeed(loaded),
      (error: unknown) => {
        console.warn('[useFullFeed] /api/feed failed:', error);
        if (isCurrent && !feed) setHasFailed(true);
      }
    );
    return () => {
      isCurrent = false;
    };
  }, [isNeeded, hasFailed, feed]);

  // A failure is not final: opening search or another page tries again.
  useEffect(() => {
    if (!isNeeded) setHasFailed(false);
  }, [isNeeded]);

  // The plain front page always shows the server's newest list, never a gap between it and an older copy.
  const shown = isNeeded ? feed : null;
  return {
    articles: useMemo(() => (shown ? mergeFeeds(initialArticles, shown.articles) : initialArticles), [shown, initialArticles]),
    groups: shown?.groups ?? initialGroups,
    status: (shown ? 'ready' : hasFailed ? 'failed' : 'loading') as FeedStatus,
    retry: useCallback(() => setHasFailed(false), []),
  };
}
