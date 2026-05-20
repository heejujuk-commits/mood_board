import { NextRequest, NextResponse } from 'next/server';
import { buildEnglishSearchQuery } from '@/lib/pinterest/keywords';
import { searchPinterestPins } from '@/lib/pinterest/scrape';
import type { PinterestSearchResponse } from '@/lib/pinterest/types';
import type { SearchVariant } from '@/lib/pinterest/variants';
import { checkRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 60;

const LOAD_MORE_LIMIT = 12;
const INITIAL_LIMIT = 20;

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const rate = checkRateLimit(`pinterest:${ip}`);
    if (!rate.ok) {
      return NextResponse.json(
        { error: `요청이 많습니다. ${rate.retryAfter}초 후 다시 시도해주세요.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const query = String(body.query ?? body.keywords ?? '').trim();
    const loadMore = Boolean(body.loadMore);
    const searchQueryOverride = String(body.searchQuery ?? '').trim();
    const excludeImageUrls: string[] = Array.isArray(body.excludeImageUrls)
      ? body.excludeImageUrls.filter((u: unknown) => typeof u === 'string')
      : [];

    if (!query && !searchQueryOverride) {
      return NextResponse.json({ error: '검색 키워드를 입력해주세요.' }, { status: 400 });
    }

    const searchQuery = searchQueryOverride || buildEnglishSearchQuery(query);
    const requestedLimit =
      typeof body.limit === 'number' && body.limit > 0
        ? Math.min(Math.floor(body.limit), 24)
        : null;
    const limit = requestedLimit ?? (loadMore ? LOAD_MORE_LIMIT : INITIAL_LIMIT);
    const scrollDepth = loadMore ? 3 : 1;
    const fallbackOffset = loadMore ? excludeImageUrls.length : 0;

    const { pins, source, message } = await searchPinterestPins(searchQuery, {
      limit,
      scrollDepth,
      excludeImageUrls,
      fallbackOffset,
    });

    const variant = (body.variant as SearchVariant) || 'default';

    const payload: PinterestSearchResponse = {
      query: query || searchQuery,
      searchQuery,
      pins,
      source,
      loadMore,
      variant,
      message:
        source === 'fallback'
          ? message
            ? `Pinterest 연결에 실패해 대체 레퍼런스를 표시합니다. (${message})`
            : 'Pinterest 연결에 실패해 대체 레퍼런스를 표시합니다.'
          : loadMore && pins.length === 0
            ? '추가 레퍼런스를 더 찾지 못했습니다. 보조 검색을 시도해보세요.'
            : undefined,
    };

    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      { error: '레퍼런스 검색 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
