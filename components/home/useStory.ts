'use client';

import type { NewsItem } from '@/types/news';
import { useBilingual } from '../BilingualContext';

/** What every story teaser needs: text in the reader's language, read state and the headline link. */
export function useStory(article: NewsItem) {
  const { lang, isRead } = useBilingual();
  return {
    title: (lang === 'vi' ? article.title_vi : article.title_en) || article.title_vi,
    lead: (lang === 'vi' ? article.summary_vi : article.summary_en)[0],
    read: isRead(article.id),
    /** `data-story` is what J/K step through. */
    linkProps: { href: `/article/${encodeURIComponent(article.id)}`, prefetch: false, 'data-story': article.id },
  };
}
