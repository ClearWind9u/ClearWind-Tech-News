import React from 'react';

/** Decorative wind streaks that drift across a section. Parent needs `relative overflow-hidden`. */
export const WindLines: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 1200 240"
    preserveAspectRatio="none"
    aria-hidden="true"
    className={`pointer-events-none absolute inset-0 h-full w-full text-emerald-600/25 dark:text-emerald-300/20 ${className}`}
  >
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path pathLength="100" className="anim-wind" d="M-20 60C180 10 320 100 560 56s420-40 680 10" />
      <path pathLength="100" className="anim-wind" style={{ animationDuration: '11s', animationDelay: '-4s' }} d="M-20 128c220 40 400-40 640-6s380 36 620-14" />
      <path pathLength="100" className="anim-wind" style={{ animationDuration: '9s', animationDelay: '-7s' }} d="M-20 196c260-36 420 28 660 0s360-30 600 8" />
    </g>
  </svg>
);
