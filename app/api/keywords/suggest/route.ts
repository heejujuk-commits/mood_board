import { NextRequest, NextResponse } from 'next/server';
import { hasSuggestContext, suggestKeywords } from '@/lib/keywords/suggest';
import type { KeywordSuggestRequest } from '@/lib/keywords/types';
import { checkRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'local';

    const rate = checkRateLimit(`keywords:${ip}`);
    if (!rate.ok) {
      return NextResponse.json(
        { error: `요청이 많습니다. ${rate.retryAfter}초 후 다시 시도해 주세요.` },
        { status: 429 }
      );
    }

    const body = (await req.json()) as KeywordSuggestRequest;

    if (!hasSuggestContext(body)) {
      return NextResponse.json(
        { error: '프로모션명, 키워드, 시즌/분위기/카테고리 중 하나 이상 입력해 주세요.' },
        { status: 400 }
      );
    }

    const result = await suggestKeywords(body);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: '추천 키워드 생성에 실패했습니다.' },
      { status: 500 }
    );
  }
}
