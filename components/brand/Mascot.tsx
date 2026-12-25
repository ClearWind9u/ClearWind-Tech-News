'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { useBilingual } from '../BilingualContext';

export type MascotMood = 'idle' | 'happy' | 'listening' | 'searching' | 'reading' | 'sleeping' | 'lost';

interface MascotProps {
  mood?: MascotMood;
  /** Width in px; the drawing is 120 x 150. */
  size?: number;
  /** Clickable (does a loop) and eyes follow the pointer. Use once per screen; elsewhere it is decoration. */
  interactive?: boolean;
  className?: string;
}

const EYE_TRAVEL = 2.2;
const INK = '#0B2A24';

function Eyes({ mood }: { mood: MascotMood }) {
  if (mood === 'happy' || mood === 'listening') {
    return (
      <g fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round">
        <path d="M43 48q4.5-6 9 0" />
        <path d="M68 48q4.5-6 9 0" />
      </g>
    );
  }
  if (mood === 'sleeping') {
    return (
      <g fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round">
        <path d="M43 46q4.5 5 9 0" />
        <path d="M68 46q4.5 5 9 0" />
      </g>
    );
  }
  return (
    <g className="mascot-eyes">
      <g className="anim-blink">
        <ellipse cx="47.5" cy="46" rx="4" ry={mood === 'lost' ? 6 : 5.2} fill={INK} />
        <ellipse cx="72.5" cy="46" rx="4" ry={mood === 'lost' ? 6 : 5.2} fill={INK} />
        <circle cx="49" cy="44" r="1.5" fill="#fff" />
        <circle cx="74" cy="44" r="1.5" fill="#fff" />
      </g>
    </g>
  );
}

function Mouth({ mood }: { mood: MascotMood }) {
  if (mood === 'lost') return <ellipse cx="60" cy="59" rx="3" ry="3.6" fill={INK} />;
  if (mood === 'happy') return <path d="M53 55q7 10 14 0z" fill={INK} />;
  return <path d="M55.5 56q4.5 4.5 9 0" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />;
}

function Prop({ mood }: { mood: MascotMood }) {
  switch (mood) {
    case 'listening':
      return (
        <g>
          <path d="M31 44C31 12 89 12 89 44" fill="none" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
          <rect x="24" y="40" width="12" height="20" rx="6" fill="#0F172A" />
          <rect x="84" y="40" width="12" height="20" rx="6" fill="#0F172A" />
          <g className="anim-note" fill="none" stroke="#F59E0B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M103 27V14l9-2v12" />
            <circle cx="100.5" cy="27" r="2.5" fill="#F59E0B" />
            <circle cx="109.5" cy="24" r="2.5" fill="#F59E0B" />
          </g>
        </g>
      );
    case 'searching':
      return (
        <g className="anim-search" fill="none" stroke="#0F172A" strokeLinecap="round">
          <circle cx="74" cy="46" r="12" strokeWidth="4" fill="#fff" fillOpacity="0.35" />
          <path d="M83 55l11 11" strokeWidth="6" />
        </g>
      );
    case 'reading':
      return (
        <g fill="none" stroke="#0F172A" strokeWidth="2.8">
          <circle cx="47.5" cy="46" r="9" />
          <circle cx="72.5" cy="46" r="9" />
          <path d="M56.5 45q3.5-2.5 7 0" />
        </g>
      );
    case 'sleeping':
      return (
        <g className="anim-note" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M92 26h8l-8 9h8" />
          <path d="M105 12h6l-6 7h6" />
        </g>
      );
    default:
      return null;
  }
}

/**
 * Sáo, a rounded kite with a wind-curl tail. "Sáo" is the flute tied to Vietnamese kites: it sings
 * when the wind blows, like the audio digest. Same drawing as the logo (public/icon.svg).
 */
export const Mascot: React.FC<MascotProps> = ({ mood = 'idle', size = 96, interactive = false, className = '' }) => {
  const { t } = useBilingual();
  const clipId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const [isLooping, setIsLooping] = useState(false);

  // Eyes follow the pointer. Written straight to CSS variables: no React render per mouse move.
  useEffect(() => {
    if (!interactive || !window.matchMedia('(hover: hover)').matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const svg = svgRef.current;
        if (!svg || document.documentElement.dataset.motion === 'off') return;
        const box = svg.getBoundingClientRect();
        const dx = e.clientX - (box.left + box.width / 2);
        const dy = e.clientY - (box.top + box.height / 3);
        const distance = Math.hypot(dx, dy) || 1;
        svg.style.setProperty('--eye-x', `${(dx / distance) * EYE_TRAVEL}px`);
        svg.style.setProperty('--eye-y', `${(dy / distance) * EYE_TRAVEL}px`);
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
    };
  }, [interactive]);

  const drawing = (
    <svg
      ref={svgRef}
      viewBox="0 0 120 150"
      width={size}
      height={size * 1.25}
      aria-hidden="true"
      className={`mascot overflow-visible ${interactive ? '' : className}`}
    >
      <g className={isLooping ? 'anim-loop' : undefined} onAnimationEnd={(e) => e.animationName === 'mascot-loop' && setIsLooping(false)}>
        <g className="anim-sway">
          <g className="anim-tail">
            <path d="M60 100c-2 12 16 12 14 24s-22 12-22 2 14-9 13 0" fill="none" stroke="#06B6D4" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M65 108l-9-5v10zM65 108l9-5v10z" fill="#F59E0B" stroke="#F59E0B" strokeWidth="2" strokeLinejoin="round" />
          </g>
          <clipPath id={clipId}>
            <rect x="60" y="0" width="60" height="110" />
          </clipPath>
          <path d="M60 10L101 48L60 98L19 48Z" fill="#34D399" stroke="#34D399" strokeWidth="14" strokeLinejoin="round" />
          <path d="M60 10L101 48L60 98L19 48Z" fill="#10B981" stroke="#10B981" strokeWidth="14" strokeLinejoin="round" clipPath={`url(#${clipId})`} />
          <path d="M60 72v24" stroke="#047857" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
          <ellipse cx="38" cy="56" rx="5" ry="3.2" fill="#FDA4AF" opacity="0.9" />
          <ellipse cx="82" cy="56" rx="5" ry="3.2" fill="#FDA4AF" opacity="0.9" />
          <Eyes mood={mood} />
          <Mouth mood={mood} />
          <Prop mood={mood} />
        </g>
      </g>
    </svg>
  );

  if (!interactive) return drawing;
  return (
    <button
      type="button"
      onClick={() => setIsLooping(true)}
      aria-label={t.mascotName}
      title={t.mascotPlay}
      className={`rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400 ${className}`}
    >
      {drawing}
    </button>
  );
};
