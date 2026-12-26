import { NextRequest, NextResponse } from 'next/server';
import { getNewsDatabase } from '@/lib/db';
import { parsePositiveInt } from '@/lib/query_params';
import { matchSearchQuery } from '@/lib/search_utils';

export const dynamic = 'force-dynamic';

const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 48;
const MAX_PAGE = 1000;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parsePositiveInt(searchParams.get('page'), 1, MAX_PAGE);
    const limit = parsePositiveInt(searchParams.get('limit'), DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
    const category = searchParams.get('category') ?? 'all';
    const origin = searchParams.get('origin') ?? 'all';
    const query = (searchParams.get('q') ?? '').trim();
    const tag = (searchParams.get('tag') ?? '').trim().toLowerCase();
    const sort = searchParams.get('sort') === 'trending' ? 'trending' : 'latest';

    const { articles } = await getNewsDatabase();

    const filtered = articles.filter((article) => {
      if (category !== 'all' && article.category !== category) return false;
      if (origin !== 'all' && article.sourceOrigin !== origin) return false;
      if (tag && !article.tags.some((t) => t.toLowerCase() === tag)) return false;
      if (
        query &&
        !matchSearchQuery(
          query,
          article.title_vi,
          article.title_en,
          article.originalTitle,
          article.summary_vi,
          article.summary_en,
          article.tags,
          article.sourceName,
          article.authorName,
          article.category
        )
      ) {
        return false;
      }
      return true;
    });

    filtered.sort((a, b) =>
      sort === 'trending'
        ? b.hotScore - a.hotScore
        : new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );

    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    const startIndex = (page - 1) * limit;

    return NextResponse.json({
      success: true,
      articles: filtered.slice(startIndex, startIndex + limit),
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('[api/news] Failed to list articles:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
