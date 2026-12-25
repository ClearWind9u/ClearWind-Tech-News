'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { pageWindow } from '@/lib/home_feed';
import { useBilingual } from '../BilingualContext';
import { focusRing } from './styles';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

const button = `press inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-md text-sm font-medium tabular-nums disabled:pointer-events-none disabled:opacity-40 ${focusRing}`;
const idle = 'text-muted hover:bg-surface-hover hover:text-body';

export const Pagination: React.FC<PaginationProps> = ({ page, totalPages, onChange }) => {
  const { t } = useBilingual();
  if (totalPages <= 1) return null;

  return (
    <nav aria-label={t.pagination} className="mt-8 flex items-center justify-between gap-2 border-t border-line pt-4 sm:justify-center">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page === 1} className={`${button} ${idle} px-3`} title={`${t.prevPage} ([)`}>
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        {t.prevPage}
      </button>
      <span className="text-sm text-muted tabular-nums sm:hidden">
        {t.homePage} {page}/{totalPages}
      </span>
      <div className="hidden items-center gap-1 sm:flex">
        {pageWindow(page, totalPages).map((item) =>
          typeof item === 'number' ? (
            <button
              key={item}
              type="button"
              onClick={() => onChange(item)}
              aria-current={item === page ? 'page' : undefined}
              aria-label={`${t.homePage} ${item}`}
              className={`${button} ${item === page ? 'bg-body font-bold text-canvas' : idle}`}
            >
              {item}
            </button>
          ) : (
            <span key={item} className="px-1 text-sm text-faint" aria-hidden="true">
              …
            </span>
          )
        )}
      </div>
      <button type="button" onClick={() => onChange(page + 1)} disabled={page === totalPages} className={`${button} ${idle} px-3`} title={`${t.nextPage} (])`}>
        {t.nextPage}
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
};
