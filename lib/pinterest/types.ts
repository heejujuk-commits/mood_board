export type RefKind = 'mood' | 'design' | 'object';

export interface PinterestPin {
  imageUrl: string;
  sourceUrl: string;
  title: string;
  width: number;
  height: number;
  kind?: RefKind;
  /** 스타일 엔진 분류 */
  styleCategory?: string;
  styleLabel?: string;
}

export interface PinStyleAnalysis {
  colors: string[];
  tags: string[];
  source: 'openai' | 'local';
}

export type SearchVariant = 'default' | 'recompose' | 'mood-shift' | 'category-focus';

export interface PinterestSearchResponse {
  query: string;
  searchQuery: string;
  pins: PinterestPin[];
  source: 'pinterest' | 'fallback';
  loadMore?: boolean;
  variant?: SearchVariant;
  message?: string;
}

export interface CategorySearchState {
  pins: PinterestPin[];
  queryEn: string;
  fetched: boolean;
}

export type CategoryCache = Record<RefKind, CategorySearchState>;

export function emptyCategoryCache(): CategoryCache {
  return {
    mood: { pins: [], queryEn: '', fetched: false },
    design: { pins: [], queryEn: '', fetched: false },
    object: { pins: [], queryEn: '', fetched: false },
  };
}
