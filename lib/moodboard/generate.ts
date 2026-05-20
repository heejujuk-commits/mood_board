import type { MoodboardData, StudioFormState } from './types';
import {
  generateColorSystem,
  type ColorStyleType,
  type ColorSystemOptions,
  type RefColorExtract,
} from './color-system';

export type { ColorStyleType, ColorSystemOptions, RefColorExtract };

const MOOD_STYLES: Record<string, string[]> = {
  화사한: ['파스텔 톤', '밝은 조명', '생동감', '경쾌한 구도'],
  고급스러운: ['딥 톤', '미니멀 구성', '프리미엄 질감', '절제된 오브젝트'],
  청량한: ['쿨 톤', '공기감', '시원한 색감', '여백'],
  포근한: ['웜 톤', '소프트 라이트', '친근함', '자연 소재'],
  미니멀: ['단순 구성', '여백 강조', '모노톤', '기하학'],
  트렌디한: ['Y2K', 'Z세대 감성', '볼드 타이포', '하이 컨트라스트'],
  레트로: ['빈티지 필름', '세피아', '아날로그', '노스탤지어'],
  자연스러운: ['오가닉', '식물', '자연광', '어스 톤'],
};

const MOOD_TEXTURES: Record<string, string[]> = {
  화사한: ['매트', '소프트 그레인', '반투명'],
  고급스러운: ['새틴', '메탈릭 포인트', '벨벳'],
  청량한: ['글로시', '워터리', '크리스탈'],
  포근한: ['니트', '코튼', '페이퍼'],
  미니멀: ['플랫', '무광', '스무스'],
  트렌디한: ['홀로그램', '네온', '글리치'],
  레트로: ['필름 그레인', '페이드', '스크래치'],
  자연스러운: ['린넨', '우드', '스톤'],
};

const CAT_OBJECTS: Record<string, MoodboardData['objects']> = {
  뷰티: [
    { emoji: '💄', name: '립스틱', desc: '메인 제품' },
    { emoji: '🧴', name: '스킨케어', desc: '보조 오브젝트' },
    { emoji: '✨', name: '글리터', desc: '포인트 질감' },
    { emoji: '🪞', name: '거울', desc: '반사 소재' },
    { emoji: '🌸', name: '꽃잎', desc: '시즌 소품' },
    { emoji: '💧', name: '워터 드롭', desc: '수분 연출' },
    { emoji: '🧊', name: '아이스 큐브', desc: '쿨링 연출' },
    { emoji: '🎀', name: '리본', desc: '기프트 무드' },
  ],
  패션: [
    { emoji: '👜', name: '핸드백', desc: '메인 제품' },
    { emoji: '👟', name: '스니커즈', desc: '라이프스타일' },
    { emoji: '🧥', name: '아우터', desc: '시즌 아이템' },
    { emoji: '⌚', name: '워치', desc: '액세서리' },
    { emoji: '🕶️', name: '선글라스', desc: '포인트' },
    { emoji: '📦', name: '패키지', desc: '언박싱' },
    { emoji: '🪡', name: '패브릭', desc: '질감 소재' },
    { emoji: '✂️', name: '디테일', desc: '마감 강조' },
  ],
  식품: [
    { emoji: '🍰', name: '디저트', desc: '메인 푸드' },
    { emoji: '☕', name: '음료', desc: '라이프스타일' },
    { emoji: '🍓', name: '과일', desc: '신선함' },
    { emoji: '🫖', name: '티웨어', desc: '테이블 세팅' },
    { emoji: '🌿', name: '허브', desc: '내추럴' },
    { emoji: '🍯', name: '시럽', desc: '광택 연출' },
    { emoji: '🥄', name: '커트러리', desc: '플랫레이' },
    { emoji: '🧺', name: '바구니', desc: '소품' },
  ],
  라이프스타일: [
    { emoji: '🕯️', name: '캔들', desc: '무드 소품' },
    { emoji: '📖', name: '북', desc: '데스크 셋업' },
    { emoji: '🪴', name: '플랜트', desc: '그린 포인트' },
    { emoji: '☕', name: '머그', desc: '일상 연출' },
    { emoji: '🖼️', name: '프레임', desc: '인테리어' },
    { emoji: '🧴', name: '디퓨저', desc: '향 연출' },
    { emoji: '✉️', name: '카드', desc: '기프트' },
    { emoji: '🎁', name: '박스', desc: '패키징' },
  ],
  전자기기: [
    { emoji: '📱', name: '스마트폰', desc: '메인 제품' },
    { emoji: '🎧', name: '이어폰', desc: '액세서리' },
    { emoji: '💻', name: '노트북', desc: '데스크' },
    { emoji: '⌨️', name: '키보드', desc: '셋업' },
    { emoji: '🔌', name: '충전기', desc: '실사용' },
    { emoji: '📷', name: '카메라', desc: '크리에이터' },
    { emoji: '🖥️', name: '모니터', desc: '워크스페이스' },
    { emoji: '✨', name: 'LED', desc: '라이팅' },
  ],
  여행: [
    { emoji: '✈️', name: '티켓', desc: '여행 모티프' },
    { emoji: '🧳', name: '캐리어', desc: '메인 소품' },
    { emoji: '🗺️', name: '지도', desc: '배경 요소' },
    { emoji: '📷', name: '폴라로이드', desc: '추억 연출' },
    { emoji: '🌊', name: '바다', desc: '배경' },
    { emoji: '🏔️', name: '산', desc: '풍경' },
    { emoji: '☀️', name: '선글라스', desc: '서머' },
    { emoji: '🧴', name: '선크림', desc: '뷰티 크로스' },
  ],
  홈인테리어: [
    { emoji: '🛋️', name: '소파', desc: '공간 연출' },
    { emoji: '🪑', name: '체어', desc: '포인트' },
    { emoji: '💡', name: '조명', desc: '무드 라이트' },
    { emoji: '🖼️', name: '아트', desc: '월 데코' },
    { emoji: '🪟', name: '커튼', desc: '자연광' },
    { emoji: '🧶', name: '러그', desc: '텍스처' },
    { emoji: '🪴', name: '플랜트', desc: '그린' },
    { emoji: '🕯️', name: '캔들', desc: '코지' },
  ],
  건강: [
    { emoji: '💊', name: '서플리먼트', desc: '메인 제품' },
    { emoji: '🥤', name: '프로틴', desc: '음료' },
    { emoji: '🧘', name: '요가 매트', desc: '라이프' },
    { emoji: '🏃', name: '러닝', desc: '액티브' },
    { emoji: '🥗', name: '샐러드', desc: '푸드' },
    { emoji: '💧', name: '물병', desc: '수분' },
    { emoji: '🌿', name: '허브', desc: '내추럴' },
    { emoji: '⚡', name: '에너지', desc: '비주얼 모티프' },
  ],
};

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function parseKeywords(raw: string): string[] {
  return raw
    .split(/[,，/\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** 첨부·링크 없이 키워드·칩만으로도 무드보드 생성 가능 */
export function hasFormSearchInput(form: StudioFormState): boolean {
  return Boolean(
    form.campaign.trim() ||
      parseKeywords(form.keywords).length > 0 ||
      form.season.length > 0 ||
      form.mood.length > 0 ||
      form.category.length > 0
  );
}

/** 프로모션명 없을 때 검색어(키워드)로 대체 */
export function getEffectiveCampaign(form: StudioFormState): string {
  if (form.campaign.trim()) return form.campaign.trim();
  const kw = parseKeywords(form.keywords);
  return kw[0] ?? '';
}

export function buildSearchQueryFromForm(form: StudioFormState): string {
  const kw = parseKeywords(form.keywords);
  const campaign = getEffectiveCampaign(form);
  return [campaign, ...kw.filter((k) => k !== campaign), ...form.season, ...form.mood, ...form.category]
    .filter(Boolean)
    .join(' / ');
}

function buildUserMsg(form: StudioFormState): string {
  const keywords = parseKeywords(form.keywords);
  return `프로모션명: ${form.campaign || '미입력'}
키워드: ${keywords.join(', ') || '없음'}
시즌: ${form.season.join(', ') || '없음'}
분위기: ${form.mood.join(', ') || '없음'}
상품 카테고리: ${form.category.join(', ') || '없음'}`;
}

export function generateMoodboard(
  form: StudioFormState,
  colorOptions?: ColorSystemOptions
): MoodboardData {
  const keywords = parseKeywords(form.keywords);
  const campaign = getEffectiveCampaign(form);
  const colorSystem = generateColorSystem(form, colorOptions);
  const palette = colorSystem.palette;

  const styleSet = new Set<string>();
  form.mood.forEach((m) => (MOOD_STYLES[m] || []).forEach((k) => styleSet.add(k)));
  keywords.forEach((k) => styleSet.add(k));
  form.category.forEach((c) => styleSet.add(`${c} 프로모션`));
  if (campaign) styleSet.add(campaign);
  ['커머셜 포토', '프로모션 비주얼', '한국 이커머스'].forEach((k) => styleSet.add(k));

  const textureSet = new Set<string>();
  form.mood.forEach((m) => (MOOD_TEXTURES[m] || []).forEach((k) => textureSet.add(k)));
  ['소프트 섀도우', '자연광', '하이키'].forEach((k) => textureSet.add(k));

  const cat = form.category[0] || '라이프스타일';
  const objects = (CAT_OBJECTS[cat] || CAT_OBJECTS.라이프스타일).slice(0, 8);

  const kw = [...keywords, ...form.mood, ...form.season].join(', ');
  const catEn = form.category.join(' ') || 'lifestyle';
  const styleHint = form.mood.join(' ') || 'clean commercial';
  const basePrompt = `Korean e-commerce promotion visual, ${catEn} campaign, ${kw}, ${styleHint}, soft studio lighting, premium commercial photography`;

  const mj_prompts = [
    { label: '메인 비주얼', prompt: `${basePrompt}, hero product arrangement --ar 16:9 --style raw --v 6` },
    { label: 'SNS 썸네일', prompt: `${basePrompt}, centered product, minimal background --ar 1:1 --style raw --v 6` },
    { label: '모바일 배너', prompt: `${basePrompt}, vertical composition, copy space top --ar 9:16 --style raw --v 6` },
  ];

  hashStr(buildUserMsg(form));

  return {
    palette,
    color_style_type: colorSystem.styleType,
    color_style_label: colorSystem.styleLabel,
    color_direction: colorSystem.direction,
    color_boldness: colorOptions?.boldness ?? 45,
    palette_variant: colorSystem.variantIndex,
    palette_from_refs: Boolean(colorOptions?.refExtracts?.length),
    style_keywords: [...styleSet].slice(0, 10),
    texture_keywords: [...textureSet].slice(0, 8),
    objects,
    mj_prompts,
  };
}
