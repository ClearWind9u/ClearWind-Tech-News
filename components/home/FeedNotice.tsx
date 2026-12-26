'use client';

import React from 'react';
import { useBilingual } from '../BilingualContext';
import { focusRing } from './styles';

export type FeedStatus = 'loading' | 'failed' | 'ready';

/** Search and saved stories work on the whole feed: says so while only part of it is here. */
export const FeedNotice: React.FC<{ status: FeedStatus; onRetry: () => void }> = ({ status, onRetry }) => {
  const { t } = useBilingual();
  if (status === 'ready') return null;
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 border-b border-line px-4 py-2 text-sm text-muted sm:px-6">
      {status === 'loading' ? t.homeLoadingStories : t.homeLoadFailed}
      {status === 'failed' && (
        <button type="button" onClick={onRetry} className={`min-h-[44px] rounded font-semibold text-accent underline-offset-4 hover:underline ${focusRing}`}>
          {t.retry}
        </button>
      )}
    </div>
  );
};
