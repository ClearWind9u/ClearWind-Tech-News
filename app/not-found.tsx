import React from 'react';
import Link from 'next/link';

// Server-rendered without the reader's language preference, so the message is shown in both languages.
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center text-body">
      <img src="/icon.svg" alt="" className="mb-6 h-10 w-10" />
      <p className="mb-2 text-sm font-medium text-faint tabular-nums">404</p>
      <h1 lang="vi" className="mb-2 text-2xl font-bold">Không tìm thấy trang</h1>
      <p lang="vi" className="mb-1 max-w-md text-muted">Bài viết có thể đã bị gỡ hoặc đổi đường dẫn.</p>
      <p lang="en" className="mb-8 max-w-md text-sm text-faint">
        Page not found. The article may have been removed or moved.
      </p>
      <Link
        href="/"
        className="inline-flex min-h-[40px] items-center rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-emerald-400"
      >
        <span lang="vi">Về trang chủ</span>&nbsp;/&nbsp;<span lang="en">Home</span>
      </Link>
    </main>
  );
}
