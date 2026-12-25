import React from 'react';
import { Bone } from '@/components/NewsSkeleton';

/** Same frames as ArticleView. */
export default function ArticleLoading() {
  return (
    <div className="min-h-screen bg-canvas" aria-busy="true">
      <div className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <img src="/icon.svg" alt="" className="h-8 w-8" />
          <Bone className="mr-auto h-5 w-28" />
          <Bone className="h-8 w-28 sm:w-72" />
        </div>
      </div>

      <main>
        <div className="border-b border-line bg-subtle">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:items-center lg:gap-12 lg:px-8 lg:py-10">
            <div className="space-y-4">
              <Bone className="h-10 w-40 !rounded-pill" />
              <Bone className="h-9 w-full lg:h-11" />
              <Bone className="h-9 w-3/4 lg:h-11" />
              <Bone className="h-4 w-1/2" />
            </div>
            <Bone className="aspect-[2/1] !rounded-lg sm:aspect-[16/9] lg:aspect-[16/10]" />
          </div>
        </div>

        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16 lg:px-8 lg:py-12">
          <div>
            <Bone className="mb-8 h-7 w-40" />
            <div className="max-w-[44rem] space-y-9">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex gap-4 sm:gap-6">
                  <Bone className="h-10 w-10 shrink-0" />
                  <div className="flex-1 space-y-3 pt-1">
                    <Bone className="h-5 w-full" />
                    <Bone className="h-5 w-11/12" />
                    <Bone className="h-5 w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-5">
            <div className="hidden h-[186px] rounded-xl bg-emerald-500/10 lg:block" />
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex gap-3">
                <Bone className="h-16 w-24 shrink-0" />
                <div className="flex-1 space-y-2 pt-1">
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
