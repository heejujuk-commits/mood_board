import { getOpenAI } from '@/lib/openai/client';
import { STUDIO_CATEGORIES, STUDIO_MOODS, STUDIO_SEASONS } from '@/lib/studio/constants';
import type { BriefAnalysisResult } from './types';
import { emptyBriefResult } from './types';

function uniq(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const v = raw.trim();
    if (!v) continue;
    const key = v.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(v);
  }
  return out;
}

function mergeResults(
  base: Partial<BriefAnalysisResult>,
  next: Partial<BriefAnalysisResult>
): BriefAnalysisResult {
  return {
    eventName: next.eventName || base.eventName || '',
    promotionName: next.promotionName || base.promotionName || '',
    period: next.period || base.period || '',
    categories: uniq([...(base.categories ?? []), ...(next.categories ?? [])]),
    mainProducts: uniq([...(base.mainProducts ?? []), ...(next.mainProducts ?? [])]),
    coreBenefits: uniq([...(base.coreBenefits ?? []), ...(next.coreBenefits ?? [])]),
    discountInfo: uniq([...(base.discountInfo ?? []), ...(next.discountInfo ?? [])]),
    mainCopyCandidates: uniq([
      ...(base.mainCopyCandidates ?? []),
      ...(next.mainCopyCandidates ?? []),
    ]),
    subCopyCandidates: uniq([
      ...(base.subCopyCandidates ?? []),
      ...(next.subCopyCandidates ?? []),
    ]),
    seasonMood: uniq([...(base.seasonMood ?? []), ...(next.seasonMood ?? [])]),
    recommendedKeywords: uniq([
      ...(base.recommendedKeywords ?? []),
      ...(next.recommendedKeywords ?? []),
    ]),
    referenceSearchQueries: uniq([
      ...(base.referenceSearchQueries ?? []),
      ...(next.referenceSearchQueries ?? []),
    ]),
  };
}

function hintsToResult(hints: Partial<BriefAnalysisResult>): BriefAnalysisResult {
  return mergeResults({}, hints);
}

function buildLocalFromText(text: string, hints: Partial<BriefAnalysisResult>): BriefAnalysisResult {
  const result = mergeResults(hints, {});

  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 80)) {
    if (!result.eventName && /행사|기획전/.test(line) && line.length < 80) {
      result.eventName = line.replace(/^[^:：]+[:：]\s*/, '').slice(0, 60);
    }
    if (!result.promotionName && /프로모션|캠페인/.test(line) && line.length < 80) {
      result.promotionName = line.replace(/^[^:：]+[:：]\s*/, '').slice(0, 60);
    }
    if (!result.period && /(\d{4}[.\-/]\d{1,2}|\d{1,2}월\s*\d{1,2}일|~\s*\d)/.test(line)) {
      result.period = line.slice(0, 80);
    }
    if (/%|할인|쿠폰|특가/.test(line)) {
      result.discountInfo.push(line.slice(0, 100));
    }
  }

  for (const s of STUDIO_SEASONS) {
    if (text.includes(s) && !result.seasonMood.includes(s)) result.seasonMood.push(s);
  }
  for (const m of STUDIO_MOODS) {
    if (text.includes(m) && !result.seasonMood.includes(m)) result.seasonMood.push(m);
  }
  for (const c of STUDIO_CATEGORIES) {
    if (text.includes(c) && !result.categories.includes(c)) result.categories.push(c);
  }

  if (!result.recommendedKeywords.length) {
    result.recommendedKeywords = uniq([
      result.eventName,
      result.promotionName,
      ...result.categories,
      ...result.mainProducts.slice(0, 5),
      ...result.coreBenefits.slice(0, 3),
    ]).filter(Boolean);
  }

  if (!result.referenceSearchQueries.length) {
    const campaign = result.eventName || result.promotionName;
    result.referenceSearchQueries = uniq([
      campaign ? `${campaign} promotion moodboard` : '',
      ...result.categories.map((c) => `${c} campaign design reference`),
      ...result.seasonMood.slice(0, 2).map((m) => `${m} aesthetic pinterest`),
    ]).filter(Boolean);
  }

  result.discountInfo = uniq(result.discountInfo).slice(0, 8);
  result.mainProducts = uniq(result.mainProducts).slice(0, 12);
  result.coreBenefits = uniq(result.coreBenefits).slice(0, 8);
  result.mainCopyCandidates = uniq(result.mainCopyCandidates).slice(0, 5);
  result.subCopyCandidates = uniq(result.subCopyCandidates).slice(0, 5);
  result.recommendedKeywords = uniq(result.recommendedKeywords).slice(0, 15);
  result.referenceSearchQueries = uniq(result.referenceSearchQueries).slice(0, 6);

  return result;
}

function parseAiJson(content: string): Partial<BriefAnalysisResult> | null {
  try {
    const cleaned = content.replace(/```json?\s*|\s*```/g, '').trim();
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    const str = (k: string) => (typeof parsed[k] === 'string' ? parsed[k] : '') as string;
    const arr = (k: string) =>
      Array.isArray(parsed[k])
        ? (parsed[k] as unknown[]).map((v) => String(v).trim()).filter(Boolean)
        : [];

    return {
      eventName: str('eventName') || str('행사명'),
      promotionName: str('promotionName') || str('프로모션명'),
      period: str('period') || str('기간'),
      categories: arr('categories').length ? arr('categories') : arr('카테고리'),
      mainProducts: arr('mainProducts').length ? arr('mainProducts') : arr('주요상품'),
      coreBenefits: arr('coreBenefits').length ? arr('coreBenefits') : arr('핵심혜택'),
      discountInfo: arr('discountInfo').length ? arr('discountInfo') : arr('할인정보'),
      mainCopyCandidates: arr('mainCopyCandidates').length
        ? arr('mainCopyCandidates')
        : arr('메인카피'),
      subCopyCandidates: arr('subCopyCandidates').length
        ? arr('subCopyCandidates')
        : arr('서브카피'),
      seasonMood: arr('seasonMood').length ? arr('seasonMood') : arr('시즌분위기'),
      recommendedKeywords: arr('recommendedKeywords').length
        ? arr('recommendedKeywords')
        : arr('추천키워드'),
      referenceSearchQueries: arr('referenceSearchQueries').length
        ? arr('referenceSearchQueries')
        : arr('레퍼런스검색어'),
    };
  } catch {
    return null;
  }
}

export async function analyzeBriefContent(
  content: string,
  hints: Partial<BriefAnalysisResult> = {}
): Promise<{ result: BriefAnalysisResult; source: 'openai' | 'local' }> {
  const hintResult = hintsToResult(hints);
  const trimmed = content.trim().slice(0, 10000);

  if (!trimmed) {
    return { result: hintResult, source: 'local' };
  }

  const openai = getOpenAI();
  if (!openai) {
    return { result: buildLocalFromText(trimmed, hints), source: 'local' };
  }

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 900,
      temperature: 0.35,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You analyze Korean e-commerce promotion briefs (Excel, PDF, docs). Extract structured fields. Return JSON only:
{
  "eventName": "",
  "promotionName": "",
  "period": "",
  "categories": [],
  "mainProducts": [],
  "coreBenefits": [],
  "discountInfo": [],
  "mainCopyCandidates": [],
  "subCopyCandidates": [],
  "seasonMood": [],
  "recommendedKeywords": [],
  "referenceSearchQueries": []
}
Rules:
- Ignore empty cells and boilerplate rows
- Prefer promotion/event names from labeled columns
- recommendedKeywords: 8-15 style/mood keywords for designers
- referenceSearchQueries: 3-6 English Pinterest search phrases
- seasonMood may include season tone words and moods like: ${STUDIO_SEASONS.join(', ')}, ${STUDIO_MOODS.join(', ')}
- categories may include: ${STUDIO_CATEGORIES.join(', ')}`,
        },
        {
          role: 'user',
          content: `Extract promotion brief fields from this content. Merge with hints when confident.\n\nHints JSON:\n${JSON.stringify(hints, null, 0)}\n\nContent:\n${trimmed}`,
        },
      ],
    });

    const parsed = parseAiJson(completion.choices[0]?.message?.content ?? '');
    if (parsed) {
      const merged = mergeResults(hints, parsed);
      if (!merged.eventName && merged.promotionName) {
        merged.eventName = merged.promotionName;
      }
      return { result: merged, source: 'openai' };
    }
  } catch {
    /* fallback */
  }

  return { result: buildLocalFromText(trimmed, hints), source: 'local' };
}
