'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { NewsDatabaseSchema, type NewsItem } from '@/types/news';
import { mergeFeeds } from '@/lib/feed';

const FullFeedSchema = z.object({
  articles: NewsDatabaseSchema.shape.articles,
  /** Missing in responses cached before this field existed. */
  groups: z.array(z.array(z.string())).optional().catch(undefined),
});
type FullFeed = z.infer<typeof FullFeedSchema>;

/** Kept for the whole visit, so coming Back from an article shows the same page at once. */
let cachedFeed: FullFeed | null = null;
let pendingFeed: Promise<FullFeed> | null = null;

async function fetchFeed(): Promise<FullFeed> {
  const res = await fetch('/api/feed');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return FullFeedSchema.parse(await res.json());
}

function loadFeed(): Promise<FullFeed> {
  pendingFeed ??= fetchFeed()
    .then((feed) => (cachedFeed = feed))
    .catch((error: unknown) => {
      pendingFeed = null; // the next attempt asks again
      throw error;
    });
  return pendingFeed;
}

/** The stories of the first paint until `isNeeded`; then every story, loaded once per visit. */
export function useFullFeed(initialArticles: NewsItem[], initialGroups: string[][], isNeeded: boolean) {
  const [feed, setFeed] = useState(cachedFeed);
  const [hasFailed, setHasFailed] = useState(false);

  const isMissing = isNeeded && !feed && !hasFailed;
  useEffect(() => {
    if (!isMissing) return;
    let isCurrent = true;
    loadFeed().then(
      (loaded) => isCurrent && setFeed(loaded),
      (error: unknown) => {
        console.warn('[useFullFeed] /api/feed failed:', error);
        if (isCurrent) setHasFailed(true);
      }
    );
    return () => {
      isCurrent = false;
    };
  }, [isMissing]);

  // A failure is not final: opening search or another page tries again.
  useEffect(() => {
    if (!isNeeded) setHasFailed(false);
  }, [isNeeded]);

  return {
    articles: useMemo(() => (feed ? mergeFeeds(initialArticles, feed.articles) : initialArticles), [feed, initialArticles]),
    groups: feed?.groups ?? initialGroups,
    status: feed ? ('ready' as const) : hasFailed ? ('failed' as const) : ('loading' as const),
    retry: useCallback(() => setHasFailed(false), []),
  };
}
