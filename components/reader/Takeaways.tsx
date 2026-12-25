import React from 'react';
import { splitFigures } from '../../lib/reader_text';

interface TakeawaysProps {
  points: string[];
  /** Point being read aloud; -1 while the headline is read, null when silent. */
  activeIndex?: number | null;
  /** Text scale: article page, reader dialog, or secondary spots (player, other language). */
  size?: 'page' | 'dialog' | 'compact';
}

/** [first point, other points] */
const TEXT: Record<NonNullable<TakeawaysProps['size']>, [string, string]> = {
  page: ['text-lg font-medium leading-relaxed sm:text-[1.375rem] sm:leading-[1.6]', 'text-base leading-relaxed sm:text-lg sm:leading-[1.7]'],
  dialog: ['text-lg font-medium leading-relaxed', 'text-base leading-relaxed'],
  compact: ['text-base font-medium leading-relaxed', 'text-[15px] leading-relaxed'],
};

/**
 * The summary as three kites on one string. The first point is the news itself, so it reads as the lead;
 * the others stay unlabelled because real summaries do not always follow a fixed set of roles.
 */
export const Takeaways: React.FC<TakeawaysProps> = ({ points, activeIndex = null, size = 'page' }) => {
  const isCompact = size === 'compact';
  const isReading = activeIndex !== null && activeIndex >= 0;

  return (
    <ol role="list" className="max-w-[44rem]">
      {points.map((point, index) => {
        const isActive = activeIndex === index;
        const isLast = index === points.length - 1;
        const text = TEXT[size][index === 0 ? 0 : 1];
        return (
          <li
            key={index}
            aria-current={isActive ? 'true' : undefined}
            className={`reveal group relative grid ${isCompact ? 'grid-cols-[32px_minmax(0,1fr)] gap-3 pb-5' : `grid-cols-[40px_minmax(0,1fr)] gap-4 ${size === 'page' ? 'pb-8 sm:gap-6' : 'pb-6'}`} last:pb-0`}
            style={{ '--i': index * 2 } as React.CSSProperties}
          >
            <span aria-hidden="true" className="relative">
              {/* Kite string to the next point; it flows while that point is being read. */}
              {!isLast && (
                <svg viewBox="0 0 8 100" preserveAspectRatio="none" className={`absolute left-1/2 w-2 -translate-x-1/2 overflow-visible ${isCompact ? '-bottom-5 top-10 h-[calc(100%-1.25rem)]' : '-bottom-8 top-12 h-[calc(100%-1rem)]'}`}>
                  <path d="M4 0C8 30 0 66 4 100" fill="none" vectorEffect="non-scaling-stroke" strokeWidth="1.5" className="stroke-emerald-600/35 dark:stroke-emerald-400/35" />
                  {isActive && <path d="M4 0C8 30 0 66 4 100" pathLength="100" fill="none" vectorEffect="non-scaling-stroke" strokeWidth="2.5" className="anim-wind stroke-emerald-600 dark:stroke-emerald-400" />}
                </svg>
              )}
              <span className={`relative block transition-transform duration-300 ease-out ${isActive ? '-translate-y-1 rotate-6' : 'group-hover:-translate-y-0.5 group-hover:rotate-6'}`}>
                <svg viewBox="0 0 40 48" className="block w-full">
                  <path
                    d="M20 4L36 20L20 43L4 20Z"
                    strokeWidth="4"
                    strokeLinejoin="round"
                    className={isActive ? 'fill-emerald-700 stroke-emerald-700' : 'fill-emerald-100 stroke-emerald-100 dark:fill-emerald-950 dark:stroke-emerald-950'}
                  />
                </svg>
                <span className={`absolute inset-x-0 top-[21%] text-center font-bold leading-none tabular-nums ${isCompact ? 'text-sm' : 'text-lg'} ${isActive ? 'text-white' : 'text-emerald-800 dark:text-emerald-300'}`}>
                  {index + 1}
                </span>
              </span>
            </span>
            <p className={`${text} pt-1 transition-colors duration-300 ${isReading && !isActive ? 'text-muted' : 'text-body'}`}>
              {splitFigures(point).map((part, i) =>
                part.isFigure ? (
                  <strong key={i} className="font-bold text-emerald-800 dark:text-emerald-300">
                    {part.text}
                  </strong>
                ) : (
                  part.text
                )
              )}
            </p>
          </li>
        );
      })}
    </ol>
  );
};
