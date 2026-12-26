'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { useBilingual } from '@/components/BilingualContext';
import { primaryButton } from '@/components/home/styles';
import { StatusPage } from '@/components/reader/StatusPage';
import { secondaryButton } from '@/components/reader/styles';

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
    <StatusPage>
      <h1 className="text-2xl font-extrabold">{t.errorTitle}</h1>
      <p className="mt-3 max-w-md text-muted">{t.errorBody}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className={primaryButton}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {t.retry}
        </button>
        <Link href="/" className={secondaryButton}>
          {t.backHome}
        </Link>
      </div>
      {error.digest && <p className="mt-6 text-xs text-muted">{error.digest}</p>}
    </StatusPage>
  );
}
