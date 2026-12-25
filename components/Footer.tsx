'use client';

import React from 'react';
import Link from 'next/link';
import { Rss } from 'lucide-react';
import { CANONICAL_CATEGORIES, getCategoryLabel } from '../types/news';
import { getCategoryVisual } from '../lib/category_visuals';
import { useBilingual } from './BilingualContext';
import { WindLines } from './brand/WindLines';
import { focusRing } from './reader/styles';

const linkClass = `group inline-flex min-h-[40px] items-center gap-2.5 rounded-sm text-muted hover:text-body hover:underline underline-offset-4 ${focusRing}`;

export const Footer: React.FC = () => {
  const { lang, t, isMotionOn, toggleMotion } = useBilingual();

  return (
    <footer className="relative mt-16 overflow-hidden border-t border-line bg-surface">
      <div className="absolute inset-x-0 top-0 h-12">
        <WindLines />
      </div>
      <div className="relative mx-auto grid max-w-7xl gap-8 px-4 pb-10 pt-14 text-sm sm:px-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.6fr)_auto] md:gap-12 lg:px-8">
        <div>
          <Link href="/" className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-sm font-display text-lg font-bold text-body ${focusRing}`}>
            <img src="/icon.svg" alt="" className="h-9 w-9" />
            ClearWind
          </Link>
          <p className="mt-2 max-w-xs leading-relaxed text-muted">{t.subTagline}</p>
        </div>

        <nav aria-label={t.categoryLabel}>
          <h2 className="mb-1 font-semibold text-body">{t.categoryLabel}</h2>
          <ul className="grid grid-cols-2 gap-x-6">
            {CANONICAL_CATEGORIES.map((category) => {
              const { icon: Icon, tone } = getCategoryVisual(category);
              return (
                <li key={category}>
                  <Link href={`/?category=${encodeURIComponent(category)}`} className={linkClass}>
                    <Icon className={`h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:rotate-6 ${tone}`} aria-hidden="true" />
                    {getCategoryLabel(category, lang)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-6 md:flex-col md:justify-start">
          <nav aria-label={t.readerFooterFollow}>
            <h2 className="mb-1 font-semibold text-body">{t.readerFooterFollow}</h2>
            <ul className="flex gap-5 md:block">
              {(['vi', 'en'] as const).map((feedLang) => (
                <li key={feedLang}>
                  <a href={`/api/rss?lang=${feedLang}`} className={linkClass}>
                    <Rss className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                    RSS ({feedLang.toUpperCase()})
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <button type="button" role="switch" aria-checked={isMotionOn} onClick={toggleMotion} title={isMotionOn ? t.motionOff : t.motionOn} className={`press inline-flex min-h-[44px] items-center gap-3 rounded-sm font-semibold text-body ${focusRing}`}>
            {t.readerMotion}
            <span aria-hidden="true" className={`flex h-6 w-11 items-center rounded-pill px-0.5 transition-colors ${isMotionOn ? 'bg-emerald-700' : 'bg-slate-500'}`}>
              <span className={`h-5 w-5 rounded-pill bg-white transition-transform duration-200 ${isMotionOn ? 'translate-x-5' : ''}`} />
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
};
