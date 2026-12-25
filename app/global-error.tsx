'use client';

import React, { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { primaryButton } from '@/components/reader/styles';
import './globals.css';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/** Replaces the root layout when that layout itself fails, so nothing here may depend on its providers. */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    console.error('[ClearWind] Root layout error:', error);
  }, [error]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('tech_news_theme');
      const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
      setTheme(stored ?? (prefersLight ? 'light' : 'dark'));
    } catch {
      // Storage blocked: stay on the dark default.
    }
  }, []);

  return (
    <html lang="vi" className={theme === 'light' ? 'light' : 'dark'}>
      {/* The web font is set by the root layout, so name a system one here. */}
      <body style={{ '--font-sans': 'system-ui' } as React.CSSProperties} className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center font-sans text-body antialiased">
        <img src="/icon.svg" alt="" className="mb-8 h-24 w-24" />
        <h1 className="text-3xl font-extrabold">Trang không tải được</h1>
        <p className="mt-3 max-w-md text-muted">Bấm Thử lại. Nếu vẫn lỗi, hãy tải lại trang.</p>
        <p lang="en" className="mt-2 max-w-md text-sm text-muted">
          The page failed to load. Try again, or reload it.
        </p>
        <button type="button" onClick={reset} className={`${primaryButton} mt-8`}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Thử lại</span>
          <span aria-hidden="true">/</span>
          <span lang="en">Try again</span>
        </button>
      </body>
    </html>
  );
}
