import { NextRequest, NextResponse } from 'next/server';
import { analyzeBriefContent } from '@/lib/brief/analyze';
import { detectFileKind, MAX_BRIEF_FILE_BYTES } from '@/lib/brief/detect-kind';
import { extractTextFromDocument } from '@/lib/brief/parse-document';
import { parseSpreadsheetBuffer } from '@/lib/brief/parse-spreadsheet';
import { fetchUrlText } from '@/lib/brief/parse-url';
import type { BriefAnalyzeResponse, BriefFileKind } from '@/lib/brief/types';
import { checkRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'local';

    const rate = checkRateLimit(`brief:${ip}`);
    if (!rate.ok) {
      return NextResponse.json(
        { error: `요청이 많습니다. ${rate.retryAfter}초 후 다시 시도해 주세요.` },
        { status: 429 }
      );
    }

    const contentType = req.headers.get('content-type') ?? '';
    let fileKind: BriefFileKind = 'unknown';
    let compactText = '';
    let hints: Partial<import('@/lib/brief/types').BriefAnalysisResult> = {};
    let sheetSummary: string | undefined;

    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData();
      const url = String(form.get('url') ?? '').trim();
      const file = form.get('file');

      if (url) {
        fileKind = 'url';
        compactText = await fetchUrlText(url);
      } else if (file && file instanceof File) {
        if (file.size > MAX_BRIEF_FILE_BYTES) {
          return NextResponse.json(
            { error: '파일 크기는 12MB 이하여야 합니다.' },
            { status: 400 }
          );
        }

        fileKind = detectFileKind(file.name, file.type);
        if (fileKind === 'unknown') {
          return NextResponse.json(
            { error: '지원하지 않는 파일 형식입니다. PDF, PPTX, DOCX, Excel, CSV를 업로드해 주세요.' },
            { status: 400 }
          );
        }

        const buffer = Buffer.from(await file.arrayBuffer());

        if (fileKind === 'xlsx' || fileKind === 'xls' || fileKind === 'csv') {
          const parsed = parseSpreadsheetBuffer(buffer, file.name);
          compactText = parsed.compactText;
          hints = parsed.hints;
          sheetSummary = parsed.sheetSummary;
        } else {
          compactText = await extractTextFromDocument(buffer, fileKind);
        }
      } else {
        return NextResponse.json(
          { error: '파일 또는 URL을 입력해 주세요.' },
          { status: 400 }
        );
      }
    } else {
      const body = await req.json();
      const url = String(body.url ?? '').trim();
      if (!url) {
        return NextResponse.json({ error: 'URL이 필요합니다.' }, { status: 400 });
      }
      fileKind = 'url';
      compactText = await fetchUrlText(url);
    }

    const hintsHaveData = Object.values(hints).some((v) =>
      Array.isArray(v) ? v.length > 0 : Boolean(v)
    );

    if (!compactText.trim() && !hintsHaveData) {
      return NextResponse.json(
        { error: '문서에서 분석할 내용을 찾지 못했습니다.' },
        { status: 422 }
      );
    }

    const { result, source } = await analyzeBriefContent(compactText, hints);

    const payload: BriefAnalyzeResponse = {
      result,
      source,
      fileKind,
      sheetSummary,
    };

    return NextResponse.json(payload);
  } catch (e) {
    const msg = e instanceof Error ? e.message : '기획안 분석에 실패했습니다.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
