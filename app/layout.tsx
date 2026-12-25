import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { BilingualProvider } from '@/components/BilingualContext';
import { SITE_URL } from '@/lib/site';
import { toJsonLd } from '@/lib/json_ld';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'ClearWind Tech News - Bản Tin Công Nghệ & IT Tinh Gọn 24/7',
  description:
    'ClearWind Tech News - Làn gió tin tức công nghệ tinh gọn 24/7. Tổng hợp và phân tích 3 điểm cốt lõi chuyên sâu từ các nguồn tin IT uy tín hàng đầu Việt Nam và thế giới.',
  keywords: [
    'ClearWind',
    'ClearWind Tech News',
    'Tin tức công nghệ',
    'Tech News Vietnam',
    'Lập trình',
    'Software Engineering',
    'DevOps',
    'Cybersecurity',
    'Hacker News',
    'Dev.to',
    'VnExpress Số Hóa',
    'GenK',
  ],
  authors: [{ name: 'ClearWind Editorial Team' }],
  creator: 'ClearWind',
  alternates: {
    canonical: SITE_URL,
  },
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    alternateLocale: ['en_US'],
    url: SITE_URL,
    title: 'ClearWind Tech News - Báo Công Nghệ & IT Tinh Gọn 24/7',
    description: 'Chắt lọc tri thức, thanh lọc thông tin công nghệ chuyên sâu mỗi ngày.',
    siteName: 'ClearWind Tech News',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'ClearWind Tech News - Báo Công Nghệ & IT Tinh Gọn',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ClearWind Tech News - Bản Tin IT Tinh Gọn',
    description: 'Chắt lọc tri thức, thanh lọc thông tin công nghệ chuyên sâu mỗi ngày.',
    images: ['/opengraph-image'],
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#090A0F' },
    { media: '(prefers-color-scheme: light)', color: '#F8FAFC' },
  ],
};

/**
 * Runs before first paint so the page never flashes the wrong theme or plays motion the reader turned off.
 * Stored choice wins; otherwise follow the OS setting.
 */
const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('tech_news_theme');var d=s?s==='dark':!window.matchMedia('(prefers-color-scheme: light)').matches;var c=document.documentElement.classList;c.add(d?'dark':'light');c.remove(d?'light':'dark');if(localStorage.getItem('clearwind_motion')==='off')document.documentElement.dataset.motion='off';}catch(e){document.documentElement.classList.add('dark');}})();`;

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'NewsMediaOrganization',
      '@id': `${SITE_URL}/#organization`,
      name: 'ClearWind Tech News',
      url: SITE_URL,
      logo: `${SITE_URL}/icon.svg`,
      description: 'Nền tảng tổng hợp và phân tích tin tức công nghệ song ngữ tự động 24/7.',
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'ClearWind Tech News',
      publisher: {
        '@id': `${SITE_URL}/#organization`,
      },
      inLanguage: ['vi-VN', 'en-US'],
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${SITE_URL}/?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="dns-prefetch" href="https://vcdn1-vnexpress.vnecdn.net" />
        <link rel="dns-prefetch" href="https://images.viblo.asia" />
        <link rel="dns-prefetch" href="https://media.dev.to" />
        <link rel="dns-prefetch" href="https://genk.mediacdn.vn" />
        <link rel="preconnect" href="https://vcdn1-vnexpress.vnecdn.net" crossOrigin="anonymous" />
        {/* RSS Autodiscovery — enables Feedly, Reeder, NewsBlur to auto-detect feeds */}
        <link rel="alternate" type="application/rss+xml" title="ClearWind Tech News (Tiếng Việt)" href="/api/rss?lang=vi" />
        <link rel="alternate" type="application/rss+xml" title="ClearWind Tech News (English)" href="/api/rss?lang=en" />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJsonLd(jsonLd) }}
        />
      </head>
      <body className="antialiased selection:bg-emerald-500 selection:text-white relative bg-canvas text-body font-sans">
        <BilingualProvider>{children}</BilingualProvider>
      </body>
    </html>
  );
}
