'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { useBilingual } from '@/components/BilingualContext';
import { StatusPage } from '@/components/reader/StatusPage';
import { primaryButton, secondaryButton } from '@/components/reader/styles';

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
    <StatusPage mood="sleeping">
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{t.errorTitle}</h1>
      <p className="mt-3 max-w-md text-balance text-muted">{t.errorBody}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className={`${primaryButton} group`}>
          <RotateCcw className="h-4 w-4 transition-transform duration-500 group-hover:-rotate-180" aria-hidden="true" />
          {t.retry}
        </button>
        <Link href="/" className={secondaryButton}>
          {t.backHome}
        </Link>
      </div>
      {error.digest && <p className="mt-6 font-mono text-xs text-faint">{error.digest}</p>}
    </StatusPage>
  );
}
