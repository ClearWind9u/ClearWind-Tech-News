'use client';

import React from 'react';
import { useBilingual } from './BilingualContext';

export const Footer: React.FC = () => {
  const { t } = useBilingual();

  return (
    <footer className="mt-16 border-t border-line py-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="font-semibold text-body">ClearWind</p>
          <p className="text-faint">{t.subTagline}</p>
        </div>
        <nav aria-label="RSS" className="flex gap-4">
          <a href="/api/rss?lang=vi" className="inline-flex min-h-[36px] items-center hover:text-body underline-offset-2 hover:underline">
            RSS (VI)
          </a>
          <a href="/api/rss?lang=en" className="inline-flex min-h-[36px] items-center hover:text-body underline-offset-2 hover:underline">
            RSS (EN)
          </a>
        </nav>
      </div>
    </footer>
  );
};
