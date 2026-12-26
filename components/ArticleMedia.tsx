'use client';

import React, { useEffect, useRef, useState } from 'react';
import { optimizeThumbnailUrl } from '../lib/thumbnail';

interface ArticleMediaProps {
  src?: string;
  /** Requested image width for CDNs that can resize. */
  width?: number;
  /** Above the fold: load right away instead of lazily. */
  priority?: boolean;
  /** Frame: size and ratio. */
  className?: string;
}

/**
 * The story photo. Renders nothing without a usable photo, so put it directly in a flex row:
 * the column and its gap disappear and the text takes the width.
 */
export const ArticleMedia: React.FC<ArticleMediaProps> = ({ src, width = 720, priority = false, className = '' }) => {
  const [failedSrc, setFailedSrc] = useState<string>();
  const imageRef = useRef<HTMLImageElement>(null);

  // A photo that failed before hydration never fires onError.
  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth === 0) setFailedSrc(src);
  }, [src]);

  if (!src || failedSrc === src) return null;
  return (
    <span data-photo className={`block shrink-0 overflow-hidden rounded bg-subtle ${className}`}>
      <img
        ref={imageRef}
        src={optimizeThumbnailUrl(src, width)}
        alt=""
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(src)}
        className="h-full w-full object-cover"
      />
    </span>
  );
};
