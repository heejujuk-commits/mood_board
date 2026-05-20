export const SUGGESTION_GROUP_KEYS = [
  'mood',
  'design',
  'photo',
  'trend',
  'commerce',
] as const;

export type SuggestionGroupKey = (typeof SUGGESTION_GROUP_KEYS)[number];

export type SuggestionGroups = Record<SuggestionGroupKey, string[]>;

export const SUGGESTION_GROUP_LABELS: Record<SuggestionGroupKey, string> = {
  mood: '분위기',
  design: '디자인 스타일',
  photo: '촬영/조명',
  trend: '트렌드',
  commerce: '이커머스 스타일',
};

export interface KeywordSuggestRequest {
  campaign?: string;
  keywords?: string;
  season?: string[];
  mood?: string[];
  category?: string[];
  refresh?: boolean;
  refreshSeed?: number;
}

export interface KeywordSuggestResponse {
  groups: SuggestionGroups;
  source: 'openai' | 'local';
}
