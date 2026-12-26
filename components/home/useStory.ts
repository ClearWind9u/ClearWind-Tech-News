'use client';

import { useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { NewsItem } from '@/types/news';
import { articleParts, navigateWithStory, teaserParts } from '@/lib/view_transition';
import { useBilingual } from '../BilingualContext';

/** A pointer that only passes over a story loads nothing. */
const HOVER_DELAY_MS = 80;

/** What every story teaser needs: text in the reader's language, read state and the headline link. */
export function useStory(article: NewsItem) {
  const { lang, isRead } = useBilingual();
  const router = useRouter();
  const linkRef = useRef<HTMLAnchorElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>();

  const href = `/article/${encodeURIComponent(article.id)}`;
  const prefetch = () => router.prefetch(href);
  return {
    title: (lang === 'vi' ? article.title_vi : article.title_en) || article.title_vi,
    lead: (lang === 'vi' ? article.summary_vi : article.summary_en)[0],
    read: isRead(article.id),
    linkProps: {
      ref: linkRef,
      href,
      /** `data-story` is what J/K step through. */
      'data-story': article.id,
      // Loading every story in view would be too much; the one about to be opened is loaded early.
      prefetch: false,
      onPointerEnter: () => {
        hoverTimer.current = setTimeout(prefetch, HOVER_DELAY_MS);
      },
      onPointerLeave: () => clearTimeout(hoverTimer.current),
      onFocus: prefetch,
      onTouchStart: prefetch,
      onNavigate: (e: { preventDefault: () => void }) => {
        e.preventDefault();
        navigateWithStory(() => router.push(href), teaserParts(linkRef.current), () => articleParts(article.id));
      },
    },
  };
}
