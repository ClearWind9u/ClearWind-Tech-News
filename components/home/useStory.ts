'use client';

import type { MouseEvent } from 'react';
import type { NewsItem } from '@/types/news';
import { useBilingual } from '../BilingualContext';

/** Plain left click opens the in-app reader; modified clicks keep normal link behavior (new tab, copy link). */
function isPlainClick(e: MouseEvent): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

/** What every story teaser needs: text in the reader's language, read state and the title link props. */
export function useStory(article: NewsItem, onSelectArticle: (article: NewsItem) => void) {
  const { lang, isRead } = useBilingual();
  return {
    title: (lang === 'vi' ? article.title_vi : article.title_en) || article.title_vi,
    lead: (lang === 'vi' ? article.summary_vi : article.summary_en)[0],
    read: isRead(article.id),
    linkProps: {
      href: `/article/${article.id}`,
      prefetch: false,
      onClick: (e: MouseEvent) => {
        if (!isPlainClick(e)) return;
        e.preventDefault();
        onSelectArticle(article);
      },
    },
  };
}
