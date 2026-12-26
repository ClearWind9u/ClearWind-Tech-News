'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';
import { useBilingual } from '../BilingualContext';
import { focusRing } from '../home/styles';

interface SearchStartProps {
  recent: string[];
  topics: string[];
  onPickRecent: (query: string) => void;
  onClearRecent: () => void;
  onPickTopic: (tag: string) => void;
  /** Adds an operator to the search text. */
  onInsert: (text: string) => void;
}

const option = `press inline-flex min-h-[44px] max-w-full items-center rounded text-left text-sm text-body hover:text-accent ${focusRing}`;
const heading = 'text-sm font-semibold text-muted';

/** What the dialog offers before anything is typed: recent searches, popular topics and, on request, the operators. */
export const SearchStart: React.FC<SearchStartProps> = ({ recent, topics, onPickRecent, onClearRecent, onPickTopic, onInsert }) => {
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
    <div className="space-y-6 px-4 py-5 sm:px-6">
      {recent.length > 0 && (
        <section aria-label={t.searchRecent}>
          <div className="flex items-center justify-between gap-3">
            <h3 className={heading}>{t.searchRecent}</h3>
            <button type="button" onClick={onClearRecent} className={`min-h-[44px] rounded text-xs text-muted underline-offset-4 hover:underline ${focusRing}`}>
              {t.searchRecentClear}
            </button>
          </div>
          <ul>
            {recent.map((query) => (
              <li key={query}>
                <button type="button" onClick={() => onPickRecent(query)} className={`${option} w-full`}>
                  <span className="truncate">{query}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {topics.length > 0 && (
        <section aria-label={t.searchPopular}>
          <h3 className={heading}>{t.searchPopular}</h3>
          <ul className="flex flex-wrap gap-x-5">
            {topics.map((tag) => (
              <li key={tag} className="max-w-full">
                <button type="button" onClick={() => onPickTopic(tag)} className={option}>
                  <span className="truncate">{tag}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <details className="group border-t border-line">
        <summary className={`flex min-h-[44px] cursor-pointer list-none items-center gap-2 rounded text-sm text-muted hover:text-body [&::-webkit-details-marker]:hidden ${focusRing}`}>
          {t.searchOperators}
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <ul className="grid gap-x-6 sm:grid-cols-2">
          {operators.map(([text, meaning]) => (
            <li key={text}>
              <button type="button" onClick={() => onInsert(text)} className={`${option} w-full gap-3`}>
                <code className="shrink-0 font-sans font-semibold">{shown[text] ?? text}</code>
                <span className="min-w-0 text-muted">{meaning}</span>
              </button>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
};
