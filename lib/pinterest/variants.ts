import type { StudioFormState } from '@/lib/moodboard/types';
import { buildEnglishSearchQuery, buildEnglishSearchQueryFromParts } from './keywords';
import { parseKeywords } from '@/lib/moodboard/generate';
import type { SearchVariant } from './types';

export type { SearchVariant };

const MOOD_EN: Record<string, string> = {
  화사한: 'bright cheerful pastel',
  고급스러운: 'luxury elegant premium',
  청량한: 'refreshing cool airy',
  포근한: 'cozy warm soft',
  미니멀: 'minimal clean simple',
  트렌디한: 'trendy editorial modern',
  레트로: 'retro vintage nostalgic',
  자연스러운: 'natural organic lifestyle',
};

const CAT_EN: Record<string, string> = {
  뷰티: 'beauty cosmetics',
  패션: 'fashion apparel',
  식품: 'food gourmet',
  라이프스타일: 'lifestyle home',
  전자기기: 'tech electronics',
  여행: 'travel adventure',
  홈인테리어: 'home interior decor',
  건강: 'health wellness',
};

const SEASON_EN: Record<string, string> = {
  봄: 'spring',
  여름: 'summer',
  가을: 'autumn',
  겨울: 'winter',
  상시: 'evergreen',
  발렌타인: 'valentine',
  크리스마스: 'christmas holiday',
  블랙프라이데이: 'black friday sale',
};

export function buildVariantSearchQuery(
  form: StudioFormState,
  variant: SearchVariant,
  moodShiftIndex = 0
): string {
  const keywords = parseKeywords(form.keywords);
  const season = form.season[0];
  const moods = form.mood.length ? form.mood : ['화사한'];
  const category = form.category[0];

  switch (variant) {
    case 'recompose': {
      const parts = [
        form.campaign,
        ...keywords.slice().reverse(),
        ...form.season,
        ...form.mood,
        ...form.category,
        'editorial layout',
        'commercial photography',
      ].filter(Boolean);
      return buildEnglishSearchQueryFromParts(parts);
    }
    case 'mood-shift': {
      const mood = moods[moodShiftIndex % moods.length];
      const moodEn = MOOD_EN[mood] || mood;
      const parts = [
        moodEn,
        category ? CAT_EN[category] || category : '',
        season ? SEASON_EN[season] || season : '',
        ...keywords.slice(0, 3),
        'moodboard inspiration',
      ].filter(Boolean);
      return buildEnglishSearchQueryFromParts(parts);
    }
    case 'category-focus': {
      if (!category) {
        return buildEnglishSearchQuery(buildSearchQueryFromForm(form));
      }
      const catEn = CAT_EN[category] || category;
      const parts = [
        catEn,
        'promotion campaign',
        season ? SEASON_EN[season] || season : '',
        form.campaign,
        'product styling flat lay',
      ].filter(Boolean);
      return buildEnglishSearchQueryFromParts(parts);
    }
    default:
      return buildEnglishSearchQuery(buildSearchQueryFromForm(form));
  }
}

function buildSearchQueryFromForm(form: StudioFormState): string {
  const keywords = parseKeywords(form.keywords);
  return [form.campaign, ...keywords, ...form.season, ...form.mood, ...form.category]
    .filter(Boolean)
    .join(' / ');
}
