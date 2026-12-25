'use client';

import React, { useCallback, useState } from 'react';
import { CategoryArt } from '../brand/CategoryArt';
import { optimizeThumbnailUrl } from '../../lib/thumbnail';

interface CoverProps {
  article: { id: string; category: string; thumbnailUrl?: string };
  /** Requested image width in px, for CDNs that can resize. */
  width: number;
  /** Frame: aspect ratio or size, and radius. */
  className?: string;
  priority?: boolean;
}

/** Story picture: the photo when it loads, otherwise the category drawing. Decorative, so no alt text. */
export const Cover: React.FC<CoverProps> = ({ article, width, className = '', priority = false }) => {
  const [failedSrc, setFailedSrc] = useState<string>();
  const src = article.thumbnailUrl;
  // A server-rendered image can fail before React attaches onError, so check once on mount too.
  const checkLoaded = useCallback(
    (img: HTMLImageElement | null) => {
      if (img?.complete && img.naturalWidth === 0) setFailedSrc(src);
    },
    [src]
  );

  return (
    <div className={`overflow-hidden bg-surface ${className}`}>
      {src && src !== failedSrc ? (
        <img
          ref={checkLoaded}
          src={optimizeThumbnailUrl(src, width)}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
      ) : (
        <CategoryArt category={article.category} seed={article.id} className="transition-transform duration-500 ease-out group-hover:scale-105" />
      )}
    </div>
  );
};
