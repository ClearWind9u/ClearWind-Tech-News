'use client';

import React, { useEffect, useRef, useState } from 'react';
import { optimizeThumbnailUrl } from '../lib/thumbnail';
import { CategoryArt } from './brand/CategoryArt';

interface ArticleMediaProps {
  src?: string;
  category: string;
  /** Article id; picks the drawing when there is no photo. */
  seed: string;
  /** Requested image width for CDNs that can resize. */
  width?: number;
  /** Above the fold: load right away instead of lazily. */
  priority?: boolean;
  /** Frame: size, ratio and radius. */
  className?: string;
}

/** The story photo when it loads, otherwise the illustrated category cover. Same frame either way. */
export const ArticleMedia: React.FC<ArticleMediaProps> = ({ src, category, seed, width = 720, priority = false, className = '' }) => {
  const [failed, setFailed] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  // A photo that failed before hydration never fires onError.
  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth === 0) setFailed(true);
  }, []);

  return (
    <div className={`relative shrink-0 overflow-hidden bg-subtle ${className}`}>
      <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-105">
        {src && !failed ? (
          <img
            ref={imageRef}
            src={optimizeThumbnailUrl(src, width)}
            alt=""
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <CategoryArt category={category} seed={seed} />
        )}
      </div>
    </div>
  );
};
