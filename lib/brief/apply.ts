import { parseKeywords } from '@/lib/moodboard/generate';
import type { StudioFormState } from '@/lib/moodboard/types';
import {
  STUDIO_CATEGORIES,
  STUDIO_MOODS,
  STUDIO_SEASONS,
} from '@/lib/studio/constants';
import type { BriefAnalysisResult } from './types';

function matchFromList(candidates: string[], options: readonly string[]): string[] {
  const found: string[] = [];
  const blob = candidates.join(' ').toLowerCase();
  for (const opt of options) {
    if (blob.includes(opt.toLowerCase())) found.push(opt);
  }
  return found;
}

function joinList(items: string[]): string {
  return items.filter(Boolean).join(', ');
}

export function applyBriefToForm(
  result: BriefAnalysisResult,
  current: StudioFormState
): StudioFormState {
  const campaign =
    result.eventName.trim() ||
    result.promotionName.trim() ||
    current.campaign;

  const keywordParts = uniqStrings([
    ...result.recommendedKeywords,
    ...result.mainProducts.slice(0, 6),
    ...result.coreBenefits.slice(0, 4),
    ...result.categories,
    ...parseKeywords(current.keywords),
  ]);

  const season = matchFromList(
    [...result.seasonMood, result.period, result.eventName, result.promotionName],
    STUDIO_SEASONS
  );
  const mood = matchFromList(result.seasonMood, STUDIO_MOODS);
  const category = matchFromList(
    [...result.categories, ...result.mainProducts, result.promotionName],
    STUDIO_CATEGORIES
  );

  return {
    campaign,
    keywords: joinList(keywordParts),
    season: season.length ? season : current.season,
    mood: mood.length ? mood : current.mood,
    category: category.length ? category : current.category,
  };
}

export function buildPinterestQueryFromBrief(result: BriefAnalysisResult): string {
  if (result.referenceSearchQueries.length) {
    return result.referenceSearchQueries.slice(0, 3).join(' / ');
  }
  const parts = [
    result.eventName || result.promotionName,
    ...result.categories,
    ...result.recommendedKeywords.slice(0, 4),
  ].filter(Boolean);
  return parts.join(' / ');
}

function uniqStrings(items: string[]): string[] {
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
