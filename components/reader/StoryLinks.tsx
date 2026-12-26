'use client';

import React from 'react';
import Link from 'next/link';
import type { NewsItem } from '../../types/news';
import { formatPublishedAt } from '../../lib/reader_text';
import { useBilingual } from '../BilingualContext';
import { focusRing } from '../home/styles';

/** Headlines separated by hairlines. */
export const StoryLinks: React.FC<{ stories: NewsItem[] }> = ({ stories }) => {
  const { lang } = useBilingual();
  return (
    <ul className="divide-y divide-line">
      {stories.map((story) => (
        <li key={story.id}>
          <Link href={`/article/${story.id}`} className={`group block rounded py-3 ${focusRing}`}>
            <span className="line-clamp-3 text-sm font-semibold text-body group-hover:text-accent">
              {(lang === 'vi' ? story.title_vi : story.title_en) || story.title_vi}
            </span>
            <span className="mt-1 block text-xs text-muted">
              {story.sourceName} · {formatPublishedAt(story.publishedAt, lang).replace(' GMT+7', '')}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
};
