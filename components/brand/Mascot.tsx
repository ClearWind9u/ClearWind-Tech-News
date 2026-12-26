import React, { useId } from 'react';

interface MascotProps {
  /** Width in px; the drawing is 120 x 150. */
  size?: number;
  className?: string;
}

const INK = '#0B2A24';

/** Sáo, the rounded kite of the logo (public/icon.svg). For empty and error screens only; the drawing itself does not move. */
export const Mascot: React.FC<MascotProps> = ({ size = 96, className = '' }) => {
  const clipId = useId();
  return (
    <svg viewBox="0 0 120 150" width={size} height={size * 1.25} aria-hidden="true" className={`overflow-visible ${className}`}>
      <clipPath id={clipId}>
        <rect x="60" y="0" width="60" height="110" />
      </clipPath>
      <path d="M60 100c-2 12 16 12 14 24s-22 12-22 2 14-9 13 0" fill="none" stroke="#06B6D4" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M60 10L101 48L60 98L19 48Z" fill="#34D399" stroke="#34D399" strokeWidth="14" strokeLinejoin="round" />
      <path d="M60 10L101 48L60 98L19 48Z" fill="#10B981" stroke="#10B981" strokeWidth="14" strokeLinejoin="round" clipPath={`url(#${clipId})`} />
      <ellipse cx="47.5" cy="46" rx="4" ry="5.2" fill={INK} />
      <ellipse cx="72.5" cy="46" rx="4" ry="5.2" fill={INK} />
      <path d="M55.5 56q4.5 4.5 9 0" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
};
