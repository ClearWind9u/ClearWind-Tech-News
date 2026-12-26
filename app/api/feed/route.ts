import { NextResponse } from 'next/server';
import { getNewsDatabase } from '@/lib/db';
import { toClientArticle } from '@/lib/feed';
import { findStoryGroups } from '@/lib/trend_clustering';

/** Full client feed, served from the CDN cache and regenerated at most every minute. */
// Next 15 route handlers are dynamic by default; opt in to static ISR.
export const dynamic = 'force-static';
export const revalidate = 60; // keep in step with app/page.tsx

export async function GET() {
  try {
    const { lastUpdated, articles } = await getNewsDatabase();
    return NextResponse.json(
      { lastUpdated, articles: articles.map(toClientArticle), groups: findStoryGroups(articles) },
      { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } }
    );
  } catch (error) {
    console.error('[api/feed] Failed to load feed:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
