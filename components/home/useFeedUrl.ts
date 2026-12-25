'use client';

import { useCallback, useEffect, useState } from 'react';
import type { NewsItem } from '@/types/news';
import { DEFAULT_FILTERS, readFilters, writeFilters, type FeedFilters } from '@/lib/filters';

function readPage(params: URLSearchParams): number {
  const page = parseInt(params.get('page') ?? '', 10);
  return Number.isInteger(page) && page > 1 ? page : 1;
}

/**
 * Feed state that lives in the address bar: filters, page and the open story.
 * The URL is read on load and on Back/Forward; afterwards state is written back with replaceState.
 */
export function useFeedUrl(articles: readonly NewsItem[], isFeedComplete: boolean) {
  const [filters, setFilterState] = useState<FeedFilters>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [activeArticle, setActiveArticleState] = useState<NewsItem | null>(null);
  /** `?article=` id that is not in the loaded subset yet. */
  const [pendingArticleId, setPendingArticleId] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  const setActiveArticle = useCallback((article: NewsItem | null) => {
    setPendingArticleId(null);
    setActiveArticleState(article);
  }, []);

  const setFilters = useCallback((next: FeedFilters) => {
    setFilterState(next);
    setPage(1);
  }, []);

  useEffect(() => {
    const restore = () => {
      const params = new URLSearchParams(window.location.search);
      const articleId = params.get('article');
      setPendingArticleId(articleId);
      if (!articleId) setActiveArticleState(null);
      setFilterState(readFilters(params));
      setPage(readPage(params));
      setIsReady(true);
    };
    restore();
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  useEffect(() => {
    if (!pendingArticleId) return;
    const found = articles.find((a) => a.id === pendingArticleId);
    if (found) setActiveArticle(found);
    else if (isFeedComplete) setPendingArticleId(null);
  }, [pendingArticleId, articles, isFeedComplete, setActiveArticle]);

  useEffect(() => {
    if (!isReady) return;
    const params = new URLSearchParams();
    const articleId = pendingArticleId ?? activeArticle?.id;
    if (articleId) params.set('article', articleId);
    writeFilters(filters, params);
    if (page > 1) params.set('page', String(page));
    if (params.toString() === new URLSearchParams(window.location.search).toString()) return;
    const query = params.toString();
    window.history.replaceState(null, '', query ? `${window.location.pathname}?${query}` : window.location.pathname);
  }, [isReady, filters, page, activeArticle, pendingArticleId]);

  return { filters, setFilters, page, setPage, activeArticle, setActiveArticle };
}
