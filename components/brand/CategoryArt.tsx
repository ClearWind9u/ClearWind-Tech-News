import React from 'react';
import { getCategoryVisual, type CategoryScene } from '../../lib/category_visuals';

interface CategoryArtProps {
  category: string;
  /** Article id: the same story always gets the same drawing, neighbours get different ones. */
  seed: string;
  className?: string;
}

/** Small deterministic generator (server and browser must draw the same picture). */
function createRandom(seed: string): (min: number, max: number) => number {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619) >>> 0;
  return (min, max) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.round(min + ((state >>> 8) / 0xffffff) * (max - min));
  };
}
type Random = ReturnType<typeof createRandom>;

const soft = { fill: 'currentColor', fillOpacity: 0.16 } as const;
const solid = { fill: 'currentColor', fillOpacity: 0.85 } as const;
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const kite = (x: number, y: number, r: number) => `M${x} ${y - r}l${r * 0.8} ${r * 0.85}l${-r * 0.8} ${r * 1.15}l${-r * 0.8} ${-r * 1.15}z`;

const SCENES: Record<CategoryScene, (random: Random) => React.ReactNode> = {
  ai: (random) => {
    const columns = [80, 160, 240].map((x, c) => (c === 1 ? [40, 90, 140] : [62, 118]).map((y) => ({ x, y: y + random(-10, 10) })));
    return (
      <>
        <g {...line} strokeWidth={2} strokeOpacity={0.45}>
          {columns.slice(0, 2).flatMap((from, c) => from.flatMap((a, i) => columns[c + 1].map((b, j) => <path key={`${c}${i}${j}`} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />)))}
        </g>
        {columns.flat().map((n, i) => (
          <path key={i} d={kite(n.x, n.y, 10 + (i % 3) * 3)} {...solid} />
        ))}
      </>
    );
  },
  code: (random) => (
    <>
      <rect x="70" y="30" width="180" height="120" rx="12" {...soft} />
      <rect x="70" y="30" width="180" height="120" rx="12" {...line} />
      <path d="M70 54h180" {...line} />
      {[84, 96, 108].map((x) => <circle key={x} cx={x} cy="42" r="3.5" {...solid} />)}
      <path d="M94 72l-10 9 10 9" {...line} />
      {[72, 88, 104, 120, 134].map((y, i) => (
        <rect key={y} x={108 + (i % 3) * 14} y={y} width={random(34, 92)} height="7" rx="3.5" fill="currentColor" fillOpacity={i % 2 ? 0.35 : 0.85} />
      ))}
    </>
  ),
  security: (random) => {
    const start = random(0, 90);
    return (
      <>
        {[72, 56].map((r, i) => (
          <circle key={r} cx="160" cy="90" r={r} {...line} strokeWidth={2} strokeOpacity={0.4} strokeDasharray={`${random(30, 70)} ${random(12, 26)}`} transform={`rotate(${start + i * 60} 160 90)`} />
        ))}
        <path d="M160 46l34 12v26c0 24-16 40-34 48-18-8-34-24-34-48V58z" {...soft} />
        <path d="M160 46l34 12v26c0 24-16 40-34 48-18-8-34-24-34-48V58z" {...line} />
        <circle cx="160" cy="82" r="8" {...solid} />
        <path d="M160 86v18" {...line} strokeWidth={6} />
      </>
    );
  },
  cloud: (random) => (
    <>
      <path d={`M${random(40, 60)} 60h${random(24, 44)}M${random(230, 250)} 44h${random(20, 40)}`} {...line} strokeOpacity={0.4} />
      <path d="M118 88a24 24 0 0 1 4-47 34 34 0 0 1 64 6 21 21 0 0 1 10 41z" {...soft} />
      <path d="M118 88a24 24 0 0 1 4-47 34 34 0 0 1 64 6 21 21 0 0 1 10 41z" {...line} />
      <path d="M132 88v18M160 88v18M188 88v18" {...line} strokeDasharray="4 7" />
      {[106, 132].map((y) => (
        <g key={y}>
          <rect x="112" y={y} width="96" height="20" rx="6" {...line} />
          <circle cx="124" cy={y + 10} r="3.5" {...solid} />
          <rect x="136" y={y + 7} width={random(24, 60)} height="6" rx="3" {...solid} />
        </g>
      ))}
    </>
  ),
  mobile: (random) => (
    <>
      <rect x="62" y="38" width="150" height="104" rx="12" {...line} strokeOpacity={0.55} />
      <path d="M62 60h150" {...line} strokeOpacity={0.55} />
      <rect x="76" y="74" width={random(44, 84)} height="8" rx="4" {...soft} />
      <rect x="76" y="92" width={random(40, 84)} height="8" rx="4" {...soft} />
      <rect x="186" y="28" width="68" height="124" rx="14" className="fill-surface" />
      <rect x="186" y="28" width="68" height="124" rx="14" {...soft} />
      <rect x="186" y="28" width="68" height="124" rx="14" {...line} />
      <path d="M212 40h16" {...line} />
      <path d={kite(220, 74, 16)} {...solid} />
      {[108, 122].map((y) => <rect key={y} x="200" y={y} width={random(22, 40)} height="6" rx="3" fill="currentColor" fillOpacity={0.4} />)}
    </>
  ),
  trends: (random) => {
    const heights = [random(22, 36), random(34, 52), random(44, 66), random(62, 80)];
    return (
      <>
        {heights.map((h, i) => <rect key={i} x={84 + i * 36} y={146 - h} width="22" height={h} rx="5" fill="currentColor" fillOpacity={0.16 + i * 0.1} />)}
        <path d={`M78 ${132 - heights[0]}C120 ${120 - heights[1]} 150 ${112 - heights[2]} 226 44`} {...line} />
        <path d={kite(238, 38, 15)} {...solid} transform="rotate(38 238 38)" />
        <path d="M70 146h176" {...line} strokeOpacity={0.5} />
      </>
    );
  },
};

/** Illustrated cover for stories without a photo: one drawing per category, varied by article. */
export const CategoryArt: React.FC<CategoryArtProps> = ({ category, seed, className = '' }) => {
  const visual = getCategoryVisual(category);
  const random = createRandom(seed);
  const windY = random(20, 50);
  // Position, size and tilt differ per story, so neighbours of one category do not look like copies.
  const shift = { x: random(-52, 52), y: random(-4, 4), angle: random(-8, 8), scale: random(74, 96) };
  const accent = { x: random(20, 300), y: random(10, 170), r: random(38, 84) };
  return (
    <div className={`relative h-full w-full overflow-hidden ${visual.tint} ${visual.tone} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <g {...line} strokeWidth={2} strokeOpacity={0.22}>
          <path d={`M-10 ${windY}c60-24 90 20 150 0s100-22 190 4`} />
          <path d={`M-10 ${windY + 116}c70 20 100-18 170 0s90 14 170-6`} />
        </g>
        <circle cx={accent.x} cy={accent.y} r={accent.r} fill="currentColor" fillOpacity={0.1} />
        <g transform={`translate(${shift.x} ${shift.y}) rotate(${shift.angle} 160 90) translate(160 90) scale(${shift.scale / 100}) translate(-160 -90)`}>
          {SCENES[visual.scene](random)}
        </g>
      </svg>
    </div>
  );
};
