import type { StudioFormState } from '@/lib/moodboard/types';
import { parseKeywords } from '@/lib/moodboard/generate';
import { buildEnglishSearchQueryFromParts } from './keywords';
import { CURATOR_DIVERSITY } from './diversity';
import type { RefKind } from './types';

export type StyleCategoryId =
  | 'editorial'
  | 'photography'
  | 'lifestyle'
  | 'mood'
  | 'minimal'
  | 'luxury'
  | 'magazine';

export interface StyleCategoryMeta {
  id: StyleCategoryId;
  label: string;
  /** Pinterest용 짧은 검색 포커스 */
  focus: string;
}

export const STYLE_CATEGORIES: StyleCategoryMeta[] = [
  { id: 'editorial', label: 'Editorial', focus: 'editorial fashion campaign photography' },
  { id: 'photography', label: 'Photography', focus: 'fashion photography lighting mood' },
  { id: 'lifestyle', label: 'Lifestyle', focus: 'lifestyle brand campaign aesthetic' },
  { id: 'mood', label: 'Mood', focus: 'color mood aesthetic editorial' },
  { id: 'minimal', label: 'Minimal', focus: 'minimal aesthetic photography' },
  { id: 'luxury', label: 'Luxury', focus: 'luxury beauty campaign aesthetic' },
  { id: 'magazine', label: 'Magazine', focus: 'magazine editorial spread photography' },
];

export const AI_STYLE_VARIANTS = [
  { id: 'cinematic', label: 'Cinematic', focus: 'cinematic ai campaign visual' },
  { id: 'surreal', label: 'Surreal', focus: 'surreal fashion ai art direction' },
  { id: 'glossy', label: 'Glossy', focus: 'glossy 3d product render ai' },
  { id: 'hyper-real', label: 'Hyper realistic', focus: 'hyper realistic ai photography' },
  { id: 'futuristic', label: 'Futuristic', focus: 'futuristic neon ai visual' },
  { id: 'brutalism', label: 'Brutalism', focus: 'brutalist graphic ai poster' },
  { id: 'liquid-chrome', label: 'Liquid chrome', focus: 'liquid chrome 3d ai aesthetic' },
] as const;

const MOOD_STYLES: StyleCategoryId[] = [
  'editorial',
  'photography',
  'lifestyle',
  'mood',
  'minimal',
  'luxury',
  'magazine',
];

export interface StyleEngineQuery {
  styleCategory: StyleCategoryId;
  styleLabel: string;
  searchQuery: string;
}

function baseParts(form: StudioFormState | undefined, rawQuery: string): string[] {
  if (form) {
    return [
      form.campaign,
      ...parseKeywords(form.keywords),
      ...form.season.slice(0, 1),
      ...form.mood.slice(0, 1),
      ...form.category.slice(0, 1),
    ].filter(Boolean);
  }
  return rawQuery
    .split(/[,/|·\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function compactBase(parts: string[]): string {
  if (!parts.length) return '';
  return buildEnglishSearchQueryFromParts(parts.slice(0, 3), { suffix: '' }).trim();
}

function shuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function buildShortQuery(base: string, focus: string): string {
  if (base) return `${base} ${focus}`.replace(/\s+/g, ' ').trim();
  return focus;
}

export function getStyleEngineBatchSize(): number {
  return 5;
}

export function getStyleEnginePinsPerQuery(): number {
  return 4;
}

export function buildStyleEngineQueries(
  form: StudioFormState | undefined,
  rawQuery: string,
  kind: RefKind,
  batchOffset = 0
): StyleEngineQuery[] {
  if (kind !== 'mood') return [];

  const parts = baseParts(form, rawQuery);
  if (!parts.length && rawQuery.trim()) parts.push(rawQuery.trim());

  const base = compactBase(parts);
  const batchSize = getStyleEngineBatchSize();
  const seed = batchOffset + CURATOR_DIVERSITY;

  const rotated = [
    ...MOOD_STYLES.slice(batchOffset % MOOD_STYLES.length),
    ...MOOD_STYLES.slice(0, batchOffset % MOOD_STYLES.length),
  ];
  const picked = shuffle(rotated, seed).slice(0, batchSize);

  return picked.map((id) => {
    const meta = STYLE_CATEGORIES.find((c) => c.id === id)!;
    return {
      styleCategory: id,
      styleLabel: meta.label,
      searchQuery: buildShortQuery(base, meta.focus).slice(0, 120),
    };
  });
}

export function usesStyleEngine(kind: RefKind): boolean {
  return kind === 'mood';
}
