import { NextRequest, NextResponse } from 'next/server';
import { getOpenAI } from '@/lib/openai/client';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { imageUrl, title, keywords = '' } = await req.json();

    if (!imageUrl) {
      return NextResponse.json({ error: '이미지 URL이 필요합니다.' }, { status: 400 });
    }

    const openai = getOpenAI();
    const baseContext = [title, keywords].filter(Boolean).join(' · ');

    if (!openai) {
      const fallback = `Korean e-commerce promotion visual inspired by Pinterest reference${baseContext ? `: ${baseContext}` : ''}. Match color palette, composition, lighting mood, and styling. Clean commercial photography, generous negative space for headline.`;
      return NextResponse.json({ prompt: fallback, source: 'local' });
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 400,
      messages: [
        {
          role: 'system',
          content:
            'You are a senior promotion art director. Analyze the reference image mood and output a single English DALL·E image prompt (2-4 sentences). Focus on color palette, composition, lighting, texture, and atmosphere. No markdown.',
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Create an image generation prompt based on this Pinterest reference.${baseContext ? ` Context: ${baseContext}` : ''}`,
            },
            { type: 'image_url', image_url: { url: imageUrl } },
          ],
        },
      ],
    });

    const prompt =
      completion.choices[0]?.message?.content?.trim() ||
      `Promotion visual matching reference style: ${baseContext}`;

    return NextResponse.json({ prompt, source: 'openai' });
  } catch {
    return NextResponse.json(
      { error: '스타일 프롬프트 생성에 실패했습니다.' },
      { status: 500 }
    );
  }
}
