import type { BriefAnalysisResult } from './types';

export type BriefFieldKey = keyof BriefAnalysisResult;

export const COLUMN_ALIASES: Record<string, BriefFieldKey> = {};

const ALIAS_GROUPS: Record<BriefFieldKey, string[]> = {
  eventName: ['행사명', '기획전명', '이벤트명', '행사', '기획전'],
  promotionName: ['프로모션명', '캠페인명', '프로모션', '캠페인', '프로젝트명'],
  period: ['기간', '행사기간', '진행기간', '노출기간', '일정', '시작일', '종료일'],
  categories: ['카테고리', '상품카테고리', '카테고리명', '분류', '업종'],
  mainProducts: ['상품명', '주요상품', '대표상품', '상품', '품목', '브랜드', '브랜드명'],
  coreBenefits: ['혜택', '핵심혜택', '프로모션혜택', '구매혜택', '제공혜택'],
  discountInfo: ['할인율', '할인', '쿠폰', '특가', '가격', '판매가', '할인가', '쿠폰혜택'],
  mainCopyCandidates: ['메인카피', '메인 카피', '메인문구', '헤드라인', '메인카피문구', '타이틀'],
  subCopyCandidates: ['서브카피', '서브 카피', '서브문구', '서브카피문구', '부제'],
  seasonMood: ['시즌', '분위기', '무드', '톤앤매너', '컨셉', '타겟', '타깃', '노출영역'],
  recommendedKeywords: ['키워드', '검색키워드', '태그', '해시태그'],
  referenceSearchQueries: ['레퍼런스', '검색어', '참고검색어', '무드보드검색어'],
};

for (const [field, aliases] of Object.entries(ALIAS_GROUPS) as [BriefFieldKey, string[]][]) {
  for (const alias of aliases) {
    COLUMN_ALIASES[normalizeHeader(alias)] = field;
  }
}

export function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[_\-/·]/g, '');
}

export function matchColumnHeader(header: string): BriefFieldKey | null {
  const norm = normalizeHeader(header);
  if (COLUMN_ALIASES[norm]) return COLUMN_ALIASES[norm];
  for (const [alias, field] of Object.entries(COLUMN_ALIASES)) {
    if (norm.includes(alias) || alias.includes(norm)) return field;
  }
  return null;
}
