'use client';

import React from 'react';
import { useBilingual } from '../BilingualContext';
import { Mascot } from '../brand/Mascot';
import { focusRing } from '../home/styles';

export interface WayOut {
  label: string;
  count: number;
  onClick: () => void;
}

/** Nothing matched: every button leads to a list that is known to have stories. */
export const NoResults: React.FC<{ waysOut: WayOut[] }> = ({ waysOut }) => {
  const { t } = useBilingual();
  return (
    <div className="flex flex-col items-start gap-5 px-5 py-8 sm:flex-row sm:px-8 sm:py-12">
      <Mascot mood="lost" size={96} className="shrink-0 text-faint" />
      <div>
        <h3 className="font-display text-lg font-bold text-body">{t.searchNoResultTitle}</h3>
        <p className="mt-1 text-sm text-muted">{t.searchNoResultHint}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {waysOut.map(({ label, count, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className={`press inline-flex min-h-[40px] items-center gap-2 rounded-pill border border-line-strong px-4 text-sm font-medium text-body hover:border-emerald-600 dark:hover:border-emerald-400 ${focusRing}`}
            >
              {label}
              <span className="text-xs tabular-nums text-faint">{count}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
