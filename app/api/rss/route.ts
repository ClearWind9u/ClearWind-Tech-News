import { NextRequest, NextResponse } from 'next/server';
import { getNewsDatabase } from '@/lib/db';
import { SITE_URL, articleUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';


function escapeXml(str: string): string {
  return (str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lang = searchParams.get('lang') === 'en' ? 'en' : 'vi';

  try {
    const db = await getNewsDatabase();
    const articles = (db.articles ?? []).slice(0, 30);

    const feedTitle =
      lang === 'vi'
        ? 'ClearWind Tech News — Bản Tin Công Nghệ & IT Tinh Gọn'
        : 'ClearWind Tech News — Curated IT Digest';
    const feedDescription =
      lang === 'vi'
        ? 'Tổng hợp tin tức công nghệ, lập trình và AI từ các nguồn uy tín. Song ngữ Việt - Anh, tự động cập nhật 24/7.'
        : 'Curated tech, software engineering and AI news from top Vietnamese and global sources. Bilingual VI-EN, updated 24/7.';

    const items = articles
      .map((article) => {
        const title =
          lang === 'vi'
            ? article.title_vi || article.title_en
            : article.title_en || article.title_vi;
        const summary =
          lang === 'vi'
            ? (article.summary_vi ?? []).join(' • ')
            : (article.summary_en ?? []).join(' • ');
        const pubDate = new Date(article.publishedAt).toUTCString();
        const link = articleUrl(article.id);
        const tags = (article.tags ?? [])
          .map((t) => `<category>${escapeXml(t)}</category>`)
          .join('\n        ');

        return `
    <item>
      <title>${escapeXml(title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(summary)}</description>
      <pubDate>${pubDate}</pubDate>
      <dc:creator>${escapeXml(article.authorName ?? article.sourceName)}</dc:creator>
      <source url="${escapeXml(article.url)}">${escapeXml(article.sourceName ?? 'ClearWind')}</source>
      ${tags}
      ${article.thumbnailUrl ? `<enclosure url="${escapeXml(article.thumbnailUrl)}" type="image/jpeg" length="0" />` : ''}
    </item>`;
      })
      .join('');

    const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
>
  <channel>
    <title>${escapeXml(feedTitle)}</title>
    <link>${SITE_URL}</link>
    <description>${escapeXml(feedDescription)}</description>
    <language>${lang === 'vi' ? 'vi-VN' : 'en-US'}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <generator>ClearWind Tech News Auto-Digest</generator>
    <ttl>360</ttl>
    <atom:link href="${SITE_URL}/api/rss?lang=${lang}" rel="self" type="application/rss+xml" />
    <image>
      <url>${SITE_URL}/icon.svg</url>
      <title>${escapeXml(feedTitle)}</title>
      <link>${SITE_URL}</link>
    </image>
    ${items}
  </channel>
</rss>`;

    return new NextResponse(rss, {
      status: 200,
      headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('[api/rss] Failed to build feed:', error);
    return new NextResponse('RSS generation error', { status: 500 });
  }
}
