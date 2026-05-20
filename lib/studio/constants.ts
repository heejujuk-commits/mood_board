export const STUDIO_SEASONS = [
  '봄',
  '여름',
  '가을',
  '겨울',
  '상시',
  '발렌타인',
  '크리스마스',
  '블랙프라이데이',
] as const;

export const STUDIO_MOODS = [
  '화사한',
  '고급스러운',
  '청량한',
  '포근한',
  '미니멀',
  '트렌디한',
  '레트로',
  '자연스러운',
] as const;

export const STUDIO_CATEGORIES = [
  '뷰티',
  '패션',
  '식품',
  '라이프스타일',
  '전자기기',
  '여행',
  '홈인테리어',
  '건강',
] as const;

export type StudioSeason = (typeof STUDIO_SEASONS)[number];
export type StudioMood = (typeof STUDIO_MOODS)[number];
export type StudioCategory = (typeof STUDIO_CATEGORIES)[number];
