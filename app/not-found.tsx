import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { StatusPage } from '@/components/reader/StatusPage';
import { primaryButton } from '@/components/reader/styles';

export const metadata: Metadata = { title: '404 | ClearWind' };

// Server-rendered without the reader's language preference, so the message is shown in both languages.
export default function NotFound() {
  return (
    <StatusPage mood="lost">
      <h1 lang="vi" className="font-display text-3xl font-extrabold sm:text-4xl">Sáo bay lạc mất rồi</h1>
      <p lang="vi" className="mt-3 max-w-md text-balance text-muted">
        Không tìm thấy trang này (404). Bài viết có thể đã bị gỡ hoặc đổi đường dẫn.
      </p>
      <p lang="en" className="mt-2 max-w-md text-balance text-sm text-muted">
        Page not found. The article may have been removed or moved.
      </p>
      <Link href="/" className={`${primaryButton} mt-8`}>
        <span lang="vi">Về trang chủ</span>
        <span aria-hidden="true">/</span>
        <span lang="en">Home</span>
      </Link>
    </StatusPage>
  );
}
