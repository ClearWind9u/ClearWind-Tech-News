'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useBilingual } from '@/components/BilingualContext';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  const { t } = useBilingual();

  useEffect(() => {
    console.error('[ClearWind] Unhandled error:', error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center text-body">
      <img src="/icon.svg" alt="" className="mb-6 h-10 w-10" />
      <h1 className="mb-2 text-2xl font-bold">{t.errorTitle}</h1>
      <p className="mb-8 max-w-md text-muted">{t.errorBody}</p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[40px] items-center rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400"
        >
          {t.retry}
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[40px] items-center rounded-lg border border-line px-4 text-sm text-body hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400"
        >
          {t.backHome}
        </Link>
      </div>
      {error.digest && <p className="mt-6 font-mono text-xs text-faint">{error.digest}</p>}
    </main>
  );
}
