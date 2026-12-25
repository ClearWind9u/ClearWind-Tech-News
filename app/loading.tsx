import React from 'react';
import { Bone, CardSkeleton, HeroSkeleton } from '@/components/NewsSkeleton';

export default function Loading() {
  return (
    <div className="min-h-screen bg-canvas" aria-busy="true">
      <div className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <img src="/icon.svg" alt="" className="h-8 w-8" />
          <Bone className="h-5 w-28" />
          <Bone className="mx-auto hidden h-10 w-full max-w-md !rounded-pill sm:block" />
          <Bone className="h-10 w-24 max-sm:ml-auto" />
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
        <HeroSkeleton />
        <div className="mb-5 mt-6 flex h-14 items-center gap-6 overflow-hidden border-b border-line">
          {['w-16', 'w-28', 'w-32', 'w-24', 'w-32', 'w-28'].map((width, i) => (
            <Bone key={i} className={`h-4 shrink-0 ${width}`} />
          ))}
        </div>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="grid content-start sm:grid-cols-2 sm:gap-5">
            {Array.from({ length: 6 }, (_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
          <div className="hidden space-y-6 lg:block">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex gap-3">
                <Bone className="h-9 w-8 shrink-0" />
                <div className="flex-1 space-y-2.5">
                  <Bone className="h-4 w-full" />
                  <Bone className="h-4 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
