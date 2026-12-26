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
    <div className="flex items-start gap-6 px-4 py-8 sm:px-6">
      <Mascot size={64} className="tilt shrink-0" />
      <div>
        <h3 className="text-lg font-extrabold text-body">{t.searchNoResultTitle}</h3>
        <p className="mt-1 text-sm text-muted">{t.searchNoResultHint}</p>
        <ul className="mt-3">
          {waysOut.map(({ label, count, onClick }) => (
            <li key={label}>
              <button type="button" onClick={onClick} className={`min-h-[44px] rounded text-left text-sm text-accent underline-offset-4 hover:underline ${focusRing}`}>
                {label} <span className="tabular-nums">({count})</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
