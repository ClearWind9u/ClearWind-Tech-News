'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { DEFAULT_FILTERS, readFilters, readPage, writeFilters, type FeedFilters } from '@/lib/filters';

interface FeedState {
  filters: FeedFilters;
  page: number;
}

const FRONT_PAGE: FeedState = { filters: DEFAULT_FILTERS, page: 1 };

/** After the first load the URL can be used in the first render: Back shows the right page without a flash. */
let isHydrated = false;

function readUrl(): FeedState {
  const params = new URLSearchParams(window.location.search);
  return { filters: readFilters(params), page: readPage(params) };
}

function toQuery({ filters, page }: FeedState): string {
  const params = writeFilters(filters);
  if (page > 1) params.set('page', String(page));
  return params.toString();
}

/** In its own component because useSearchParams would stop the page around it from being rendered on the server. */
const UrlListener: React.FC<{ onChange: () => void }> = ({ onChange }) => {
  const params = useSearchParams();
  useEffect(onChange, [params, onChange]);
  return null;
};

/**
 * Filters and page live in the address bar. The URL is read on load, on Back/Forward and when a link to
 * `/?category=…` is followed; changes made here are written back with replaceState.
 */
export function useFeedUrl() {
  const router = useRouter();
  const [state, setState] = useState<FeedState>(() => (isHydrated && window.location.pathname === '/' ? readUrl() : FRONT_PAGE));
  const [isReady, setIsReady] = useState(false);

  const syncFromUrl = useCallback(() => {
    isHydrated = true;
    if (window.location.pathname !== '/') return;
    const articleId = new URLSearchParams(window.location.search).get('article');
    if (articleId) {
      router.replace(`/article/${encodeURIComponent(articleId)}`); // links shared when stories opened in a dialog
      return;
    }
    const next = readUrl();
    setState((current) => (toQuery(current) === toQuery(next) ? current : next));
    setIsReady(true);
  }, [router]);

  useEffect(() => {
    if (!isReady || window.location.pathname !== '/') return;
    const query = toQuery(state);
    if (query === new URLSearchParams(window.location.search).toString()) return;
    window.history.replaceState(null, '', query ? `/?${query}` : '/');
  }, [isReady, state]);

  return {
    ...state,
    /** The state above comes from the URL, no longer from the server's front page. */
    isReady,
    setFeed: setState,
    urlListener: (
      <Suspense fallback={null}>
        <UrlListener onChange={syncFromUrl} />
      </Suspense>
    ),
  };
}
