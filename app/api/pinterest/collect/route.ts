import { NextRequest, NextResponse } from 'next/server';
import { collectPinsForTab } from '@/lib/pinterest/collect';
import type { RefKind } from '@/lib/pinterest/types';
import type { StudioFormState } from '@/lib/moodboard/types';
import { checkRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 120;

const VALID_KINDS: RefKind[] = ['mood', 'design', 'object'];

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const rate = checkRateLimit(`pinterest-collect:${ip}`);
    if (!rate.ok) {
      return NextResponse.json(
        { error: `요청이 많습니다. ${rate.retryAfter}초 후 다시 시도해주세요.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const query = String(body.query ?? body.keywords ?? '').trim();
    const kind = body.kind as RefKind;
    const loadMore = Boolean(body.loadMore);
    const batchOffset = typeof body.batchOffset === 'number' ? body.batchOffset : 0;
    const singleQuery = String(body.searchQuery ?? '').trim() || undefined;
    const objectFocus = String(body.objectFocus ?? '').trim() || undefined;

    if (!query && !singleQuery) {
      return NextResponse.json({ error: '검색 키워드를 입력해주세요.' }, { status: 400 });
    }

    if (!VALID_KINDS.includes(kind)) {
      return NextResponse.json({ error: '유효하지 않은 탭입니다.' }, { status: 400 });
    }

    const form = body.form as StudioFormState | undefined;
    const excludeImageUrls: string[] = Array.isArray(body.excludeImageUrls)
      ? body.excludeImageUrls.filter((u: unknown) => typeof u === 'string')
      : [];
    const existingPins = Array.isArray(body.existingPins) ? body.existingPins : [];

    const result = await collectPinsForTab(kind, query, {
      form,
      excludeImageUrls,
      batchOffset,
      loadMore,
      singleQuery,
      objectFocus,
      existingPins: loadMore ? existingPins : [],
    });

    return NextResponse.json({
      query,
      kind,
      searchQuery: result.queryEn,
      pins: result.pins,
      source: result.source,
      loadMore,
      message: result.message,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : '레퍼런스 수집 중 오류가 발생했습니다';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
