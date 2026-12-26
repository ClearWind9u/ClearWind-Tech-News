'use client';

import React from 'react';
import Link from 'next/link';
import { CANONICAL_CATEGORIES, getCategoryLabel } from '../types/news';
import { useBilingual } from './BilingualContext';
import { container, focusRing } from './home/styles';

const linkClass = `inline-flex min-h-[44px] items-center rounded underline-offset-4 hover:text-accent hover:underline sm:min-h-[36px] ${focusRing}`;

export const Footer: React.FC = () => {
  const { lang, t } = useBilingual();

  return (
    <footer className="mt-10 border-t border-line text-sm text-muted">
      <div className={`${container} grid gap-8 py-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] md:gap-12`}>
        <div>
          <p className="text-base font-extrabold text-body">ClearWind</p>
          <p className="mt-1 max-w-xs">{t.subTagline}</p>
        </div>
        <nav aria-label={t.categoryLabel}>
          <ul className="grid grid-cols-2 gap-x-6">
            {CANONICAL_CATEGORIES.map((category) => (
              <li key={category}>
                <Link href={`/?category=${encodeURIComponent(category)}`} className={linkClass}>
                  {getCategoryLabel(category, lang)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ul className="flex gap-6 md:block">
          {(['vi', 'en'] as const).map((feedLang) => (
            <li key={feedLang}>
              <a href={`/api/rss?lang=${feedLang}`} className={linkClass}>
                RSS {feedLang === 'vi' ? 'tiếng Việt' : 'English'}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
};
