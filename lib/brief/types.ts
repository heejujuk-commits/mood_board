export interface BriefAnalysisResult {
  eventName: string;
  promotionName: string;
  period: string;
  categories: string[];
  mainProducts: string[];
  coreBenefits: string[];
  discountInfo: string[];
  mainCopyCandidates: string[];
  subCopyCandidates: string[];
  seasonMood: string[];
  recommendedKeywords: string[];
  referenceSearchQueries: string[];
}

export function emptyBriefResult(): BriefAnalysisResult {
  return {
    eventName: '',
    promotionName: '',
    period: '',
    categories: [],
    mainProducts: [],
    coreBenefits: [],
    discountInfo: [],
    mainCopyCandidates: [],
    subCopyCandidates: [],
    seasonMood: [],
    recommendedKeywords: [],
    referenceSearchQueries: [],
  };
}

export type BriefFileKind =
  | 'pdf'
  | 'pptx'
  | 'docx'
  | 'xlsx'
  | 'xls'
  | 'csv'
  | 'url'
  | 'unknown';

export interface BriefAnalyzeResponse {
  result: BriefAnalysisResult;
  source: 'openai' | 'local';
  fileKind: BriefFileKind;
  sheetSummary?: string;
}
