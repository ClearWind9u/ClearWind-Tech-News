'use client';

import React, { useState } from 'react';
import { optimizeThumbnailUrl } from '../lib/thumbnail';
import { BrainCircuit, Cloud, Code2, Rocket, ShieldCheck, Smartphone, type LucideIcon } from 'lucide-react';

interface CategoryVisual {
  icon: LucideIcon;
  /** Icon color only; the placeholder surface stays neutral so a grid of them stays calm. */
  tone: string;
}

const CATEGORY_VISUALS: Record<string, CategoryVisual> = {
  'AI & Machine Learning': { icon: BrainCircuit, tone: 'text-violet-600 dark:text-violet-300' },
  'Software Engineering': { icon: Code2, tone: 'text-emerald-700 dark:text-emerald-300' },
  Cybersecurity: { icon: ShieldCheck, tone: 'text-rose-600 dark:text-rose-300' },
  'DevOps & Cloud': { icon: Cloud, tone: 'text-sky-700 dark:text-sky-300' },
  'Mobile & Web': { icon: Smartphone, tone: 'text-cyan-700 dark:text-cyan-300' },
  'Tech Trends & Startups': { icon: Rocket, tone: 'text-amber-700 dark:text-amber-300' },
};
const FALLBACK_VISUAL = CATEGORY_VISUALS['Tech Trends & Startups'];

interface ArticleMediaProps {
  src?: string;
  category: string;
  /** Shown on the placeholder so image-less cards still say where the story is from. */
  sourceName: string;
  variant: 'card' | 'thumb';
}

/**
 * Fixed-ratio media slot: the photo when it loads, otherwise a calm category placeholder.
 * Every card gets the same frame, so the grid stays even whether or not the source has an image.
 */
export const ArticleMedia: React.FC<ArticleMediaProps> = ({ src, category, sourceName, variant }) => {
  const [failed, setFailed] = useState(false);
  const visual = CATEGORY_VISUALS[category] ?? FALLBACK_VISUAL;
  const Icon = visual.icon;
  const showImage = Boolean(src) && !failed;
  const imageUrl = src ? optimizeThumbnailUrl(src, variant === 'card' ? 720 : 240) : undefined;

  const frame =
    variant === 'card'
      ? 'aspect-[16/9] w-full rounded-xl'
      : 'hidden h-16 w-24 shrink-0 rounded-lg sm:block';
  const media = (
    <div className={`relative overflow-hidden bg-subtle ${frame}`}>
      {showImage ? (
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5" aria-hidden="true">
          <Icon className={`${variant === 'card' ? 'h-7 w-7' : 'h-5 w-5'} ${visual.tone}`} strokeWidth={1.5} />
          {variant === 'card' && <span className="text-xs text-faint">{sourceName}</span>}
        </div>
      )}
    </div>
  );

  if (variant === 'thumb') return media;

  // On the single-column mobile feed an image-less placeholder only costs space; the grid needs it from sm up.
  return <div className={`px-2 pt-2 ${showImage ? '' : 'hidden sm:block'}`}>{media}</div>;
};
