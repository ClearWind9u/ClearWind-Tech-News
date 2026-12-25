'use client';

import React, { RefObject, useEffect, useRef } from 'react';

/** Bar under the page header; a small kite flies along it as the target scrolls by. Parent needs `relative`. */
export const ReadingProgress: React.FC<{ target: RefObject<HTMLElement> }> = ({ target }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const kiteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      const root = rootRef.current;
      const content = target.current;
      if (!root || !content || !barRef.current || !kiteRef.current) return;
      const distance = content.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
            const progress = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 1;
      // Hidden at the very top, and when the whole story already fits on screen.
      root.style.opacity = distance > 40 && progress > 0 ? '1' : '0';
      barRef.current.style.transform = `scaleX(${progress})`;
      kiteRef.current.style.transform = `translateX(${progress * 100}%)`;
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [target]);

  return (
    <div ref={rootRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0 -bottom-px h-[3px] overflow-x-clip opacity-0">
      <div ref={barRef} className="h-full origin-left scale-x-0 bg-emerald-600 dark:bg-emerald-400" />
      <div ref={kiteRef} className="absolute inset-y-0 left-0 w-[calc(100%-18px)]">
        <svg viewBox="0 0 20 24" className="absolute -top-2 left-0 w-[18px]">
          <path d="M10 2L18 10L10 22L2 10Z" className="fill-emerald-600 stroke-canvas dark:fill-emerald-400" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
};
