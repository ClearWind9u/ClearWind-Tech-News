import React from 'react';

/** Placeholder block; colour comes from the theme, the pulse stops with reduced motion. */
export const Bone: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`rounded-xs bg-slate-200 motion-safe:animate-pulse dark:bg-white/10 ${className}`} />
);

/** Same frames as HomeHero: lead story on the left, greeting strip and two stories on the right. */
export const HeroSkeleton: React.FC = () => (
  <div className="grid gap-3 sm:gap-4 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-5">
    <div className="h-[74px] rounded-lg bg-emerald-100 dark:bg-emerald-950 sm:h-[218px] lg:col-span-5 lg:col-start-8 lg:row-start-1" />
    <div className="rounded-lg border border-line bg-surface lg:col-span-7 lg:col-start-1 lg:row-span-2 lg:row-start-1">
      <Bone className="aspect-[2/1] !rounded-b-none !rounded-t-[15px] lg:aspect-[21/10]" />
      <div className="space-y-3 px-4 py-5 sm:px-5">
        <Bone className="h-8 w-full" />
        <Bone className="h-8 w-3/5" />
        <Bone className="h-4 w-11/12" />
        <Bone className="h-4 w-4/5" />
      </div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:grid-cols-1">
      {[0, 1].map((i) => (
        <div key={i} className="flex gap-4 rounded-lg border border-line bg-surface p-2.5">
          <Bone className="min-h-[104px] w-28 shrink-0 sm:w-36" />
          <div className="flex-1 space-y-2.5 pt-2">
            <Bone className="h-3 w-20" />
            <Bone className="h-4 w-full" />
            <Bone className="h-4 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

/** Same frames as NewsCard: a text row with a small picture on phones, a tile from sm up. */
export const CardSkeleton: React.FC = () => (
  <div className="flex gap-3 border-b border-line py-4 sm:block sm:rounded-lg sm:border sm:bg-surface sm:py-0">
    <Bone className="order-last h-20 w-28 shrink-0 sm:aspect-[16/9] sm:h-auto sm:w-full sm:!rounded-b-none sm:!rounded-t-[15px]" />
    <div className="flex-1 space-y-2.5 sm:p-4">
      <Bone className="h-4 w-full" />
      <Bone className="h-4 w-3/4" />
      <Bone className="h-3 w-2/5" />
    </div>
  </div>
);
