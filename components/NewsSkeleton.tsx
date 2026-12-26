import React from 'react';

/** Still placeholder block. */
const Bone: React.FC<{ className?: string }> = ({ className = '' }) => <div className={`rounded bg-line ${className}`} />;

/** Same frame as StoryRow. */
const RowSkeleton: React.FC = () => (
  <div className="flex gap-4 py-3 sm:gap-6">
    <Bone className="hidden h-4 w-11 shrink-0 sm:block" />
    <div className="flex-1 space-y-2.5 pt-1">
      <Bone className="h-4 w-11/12" />
      <Bone className="h-4 w-3/5" />
      <Bone className="h-3 w-1/3" />
    </div>
    <Bone className="aspect-video w-24 self-start sm:w-40" />
  </div>
);

export const FeedSkeleton: React.FC = () => (
  <div className="divide-y divide-line" aria-hidden="true">
    {Array.from({ length: 8 }, (_, i) => (
      <RowSkeleton key={i} />
    ))}
  </div>
);
