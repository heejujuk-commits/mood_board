import { NextRequest, NextResponse } from 'next/server';
import { getOpenAI } from '@/lib/openai/client';

export const runtime = 'nodejs';

const FALLBACK_TAGS = ['commercial', 'promotion', 'clean layout', 'modern'];

function fallbackAnalysis(title: string, keywords: string) {
  const text = `${title} ${keywords}`.toLowerCase();
  const tags = [...FALLBACK_TAGS];
  if (text.includes('minimal')) tags.push('minimal');
  if (text.includes('luxury') || text.includes('premium')) tags.push('luxury');
  if (text.includes('pastel') || text.includes('soft')) tags.push('pastel');
  return {
    colors: ['#F5F5F0', '#E8E4DF', '#6B6B68', '#1A1A18'],
    tags: [...new Set(tags)].slice(0, 6),
    source: 'local' as const,
  };
}

export async function POST(req: NextRequest) {
  try {
    const { imageUrl, title = '', keywords = '' } = await req.json();

    if (!imageUrl) {
      return NextResponse.json({ error: '이미지 URL이 필요합니다.' }, { status: 400 });
    }

    const openai = getOpenAI();
    if (!openai) {
      return NextResponse.json(fallbackAnalysis(title, keywords));
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 280,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'Analyze the reference image for a Korean promotion designer. Reply JSON only: {"colors":["#hex",...],"tags":["tag",...]}. colors: 4-6 dominant hex colors. tags: 4-8 English style keywords (lowercase).',
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Analyze style.${title ? ` Title: ${title}` : ''}${keywords ? ` Context: ${keywords}` : ''}`,
            },
            { type: 'image_url', image_url: { url: imageUrl } },
          ],
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content?.trim() || '{}';
    let parsed: { colors?: string[]; tags?: string[] } = {};
    try {
      parsed = JSON.parse(raw);
    } catch {
      return NextResponse.json(fallbackAnalysis(title, keywords));
    }

    const colors = (parsed.colors ?? [])
      .filter((c) => typeof c === 'string' && /^#[0-9A-Fa-f]{6}$/.test(c))
      .slice(0, 6);
    const tags = (parsed.tags ?? [])
      .filter((t) => typeof t === 'string' && t.length > 0)
      .map((t) => String(t).toLowerCase())
      .slice(0, 8);

    if (!colors.length || !tags.length) {
      return NextResponse.json(fallbackAnalysis(title, keywords));
    }

    return NextResponse.json({ colors, tags, source: 'openai' });
  } catch {
    return NextResponse.json(
      { error: '스타일 분석에 실패했습니다.' },
      { status: 500 }
    );
  }
}
