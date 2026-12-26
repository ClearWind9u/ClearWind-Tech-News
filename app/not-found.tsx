import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { primaryButton } from '@/components/home/styles';
import { StatusPage } from '@/components/reader/StatusPage';

export const metadata: Metadata = { title: '404 | ClearWind' };

// Server-rendered without the reader's language preference, so the message is shown in both languages.
export default function NotFound() {
  return (
    <StatusPage>
      <h1 lang="vi" className="text-2xl font-extrabold">Không tìm thấy trang này</h1>
      <p lang="vi" className="mt-3 max-w-md text-muted">
        Bài viết có thể đã bị gỡ hoặc đổi đường dẫn.
      </p>
      <p lang="en" className="mt-2 max-w-md text-sm text-muted">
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
