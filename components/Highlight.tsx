import React from 'react';
import { highlightRanges } from '@/lib/highlight';

interface HighlightProps {
  text: string;
  /** Raw query, operators allowed; only its words, phrases and tags are marked. */
  query: string;
}

export const Highlight: React.FC<HighlightProps> = ({ text, query }) => {
  const parts: React.ReactNode[] = [];
  let position = 0;
  for (const [start, end] of highlightRanges(text, query)) {
    parts.push(
      text.slice(position, start),
      <mark key={start} className="rounded-[3px] bg-emerald-500/20 text-inherit dark:bg-emerald-400/25">
        {text.slice(start, end)}
      </mark>
    );
    position = end;
  }
  return (
    <>
      {parts}
      {text.slice(position)}
    </>
  );
};
