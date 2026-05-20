import { NextRequest, NextResponse } from 'next/server';
import { getOpenAI } from '@/lib/openai/client';
import { checkRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

const SIZE_MAP: Record<string, '1024x1024' | '1792x1024' | '1024x1792'> = {
  '16-9': '1792x1024',
  '3-1': '1792x1024',
  '1-1': '1024x1024',
  '9-16': '1024x1792',
};

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const rate = checkRateLimit(`images:${ip}`);
    if (!rate.ok) {
      return NextResponse.json(
        { error: `요청이 많습니다. ${rate.retryAfter}초 후 다시 시도해주세요.` },
        { status: 429 }
      );
    }

    const { prompt, ratio = '16-9' } = await req.json();
    if (!prompt?.trim()) {
      return NextResponse.json({ error: '프롬프트가 필요합니다.' }, { status: 400 });
    }

    const openai = getOpenAI();
    if (!openai) {
      return NextResponse.json(
        { error: 'OPENAI_API_KEY가 설정되지 않았습니다.' },
        { status: 503 }
      );
    }

    const size = SIZE_MAP[ratio] ?? '1792x1024';

    const result = await openai.images.generate({
      model: 'dall-e-3',
      prompt: prompt.slice(0, 4000),
      n: 1,
      size,
      quality: 'standard',
    });

    const imageUrl = result.data?.[0]?.url;
    if (!imageUrl) {
      return NextResponse.json({ error: '이미지 생성에 실패했습니다.' }, { status: 502 });
    }

    return NextResponse.json({ imageUrl, prompt, size });
  } catch {
    return NextResponse.json({ error: '이미지 생성 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
