import type { BriefAnalysisResult } from './types';

export function listToText(items: string[]): string {
  return items.join(', ');
}

export function textToList(raw: string): string[] {
  return raw
    .split(/[,，/\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function briefLoadingLabel(fileKind: string): string {
  if (fileKind === 'xlsx' || fileKind === 'xls' || fileKind === 'csv') {
    return '엑셀 분석 중…';
  }
  return '기획안 분석 중…';
}

export function hasBriefContent(r: BriefAnalysisResult): boolean {
  return Boolean(
    r.eventName ||
      r.promotionName ||
      r.period ||
      r.categories.length ||
      r.mainProducts.length ||
      r.recommendedKeywords.length
  );
}
