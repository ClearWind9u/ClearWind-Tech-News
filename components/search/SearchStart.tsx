'use client';

import React from 'react';
import { History, Trash2 } from 'lucide-react';
import { useBilingual } from '../BilingualContext';
import { Mascot } from '../brand/Mascot';
import { focusRing } from '../home/styles';

interface SearchStartProps {
  recent: string[];
  onPickRecent: (query: string) => void;
  onClearRecent: () => void;
  /** Adds an operator to the search text. */
  onInsert: (text: string) => void;
}

const row = `press flex min-h-[40px] items-center gap-2.5 rounded-md px-2 text-left text-[13px] hover:bg-surface-hover ${focusRing}`;

/** What the dialog offers before anything is typed: recent searches and the search operators. */
export const SearchStart: React.FC<SearchStartProps> = ({ recent, onPickRecent, onClearRecent, onInsert }) => {
  const { lang, t } = useBilingual();
  const isVi = lang === 'vi';
  const operators: Array<[text: string, meaning: string]> = [
    [isVi ? 'nguồn:' : 'source:', t.searchOpSource],
    ['tag:', t.searchOpTag],
    [isVi ? 'mục:' : 'cat:', t.searchOpCategory],
    [isVi ? 'tác giả:' : 'author:', t.searchOpAuthor],
    [isVi ? 'từ:' : 'after:', t.searchOpAfter],
    [isVi ? 'đến:' : 'before:', t.searchOpBefore],
    ['is:unread', t.searchOpStatus],
    ['points:>100', t.searchOpPoints],
    ['time:<5', t.searchOpTime],
    ['"', t.searchOpPhrase],
    ['-', t.searchOpExclude],
    ['OR', t.searchOpOr],
  ];
  const shown: Record<string, string> = { '"': '"…"', '-': '-…', OR: '… OR …' };

  return (
    <div className="space-y-5 px-4 pb-2 pt-4 sm:px-5">
      <div className="flex items-center gap-4">
        <Mascot mood="searching" size={64} className="shrink-0 text-faint" />
        <div>
          <h3 className="font-display text-lg font-bold text-body">{t.searchStartTitle}</h3>
          <p className="mt-0.5 text-sm text-muted">{t.searchStartHint}</p>
        </div>
      </div>

      {recent.length > 0 && (
        <section aria-label={t.searchRecent}>
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-body">{t.searchRecent}</h4>
            <button type="button" onClick={onClearRecent} className={`${row} text-muted hover:text-body`}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {t.searchRecentClear}
            </button>
          </div>
          <ul className="flex flex-wrap gap-1.5">
            {recent.map((query) => (
              <li key={query} className="max-w-full">
                <button
                  type="button"
                  onClick={() => onPickRecent(query)}
                  className={`press inline-flex min-h-[40px] max-w-full items-center gap-1.5 rounded-pill border border-line px-3 text-[13px] text-body hover:border-emerald-600 dark:hover:border-emerald-400 ${focusRing}`}
                >
                  <History className="h-3.5 w-3.5 shrink-0 text-faint" aria-hidden="true" />
                  <span className="truncate">{query}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label={t.searchOperators}>
        <h4 className="mb-1 text-sm font-semibold text-body">{t.searchOperators}</h4>
        <ul className="-mx-2 grid grid-cols-2 lg:grid-cols-3">
          {operators.map(([text, meaning]) => (
            <li key={text}>
              <button type="button" onClick={() => onInsert(text)} className={`${row} h-full w-full max-sm:flex-col max-sm:items-start max-sm:gap-1 max-sm:py-1.5`}>
                <code className="shrink-0 rounded-[6px] bg-emerald-500/10 px-1.5 py-0.5 font-mono text-xs text-emerald-800 dark:text-emerald-300">{shown[text] ?? text}</code>
                <span className="max-w-full truncate text-muted">{meaning}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
