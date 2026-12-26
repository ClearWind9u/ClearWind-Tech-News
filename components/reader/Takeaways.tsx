import React from 'react';

interface TakeawaysProps {
  points: string[];
  /** Point being read aloud; -1 while the headline is read, null when silent. */
  activeIndex?: number | null;
}

/** The summary as a plain numbered list. While the voice reads, the other points step back. */
export const Takeaways: React.FC<TakeawaysProps> = ({ points, activeIndex = null }) => (
  <ol role="list" className="space-y-4">
    {points.map((point, index) => {
      const isActive = activeIndex === index;
      const isBehind = activeIndex !== null && activeIndex >= 0 && !isActive;
      return (
        <li key={index} aria-current={isActive ? 'true' : undefined} className={`grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 text-base ${isBehind ? 'text-muted' : 'text-body'}`}>
          <span aria-hidden="true" className="tabular-nums text-muted">
            {index + 1}
          </span>
          <p>{point}</p>
        </li>
      );
    })}
  </ol>
);
