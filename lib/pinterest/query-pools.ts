import type { StudioFormState } from '@/lib/moodboard/types';
import { parseKeywords, getEffectiveCampaign } from '@/lib/moodboard/generate';
import { buildEnglishSearchQueryFromParts } from './keywords';
import type { RefKind } from './types';

export const TAB_PIN_MAX = 20;
export const TAB_PIN_MIN = 12;
export const PINS_PER_QUERY = 5;
/** 한 라운드에 시도할 query 수 */
export const QUERIES_PER_ROUND = 8;

export interface PoolQuery {
  searchQuery: string;
  styleCategory: string;
  styleLabel: string;
}

const MOOD_POOL: { focus: string; label: string; cat: string }[] = [
  { focus: 'fashion editorial photography', label: 'Editorial', cat: 'editorial' },
  { focus: 'summer fashion mood', label: 'Summer', cat: 'summer' },
  { focus: 'lifestyle campaign photography', label: 'Lifestyle', cat: 'lifestyle' },
  { focus: 'magazine style fashion', label: 'Magazine', cat: 'magazine' },
  { focus: 'korean fashion lifestyle', label: 'Korean', cat: 'korean' },
  { focus: 'vacation mood photography', label: 'Vacation', cat: 'vacation' },
  { focus: 'beauty editorial photography', label: 'Beauty', cat: 'beauty' },
  { focus: 'casual fashion campaign', label: 'Casual', cat: 'casual' },
  { focus: 'aesthetic campaign mood', label: 'Mood', cat: 'mood' },
  { focus: 'luxury beauty campaign aesthetic', label: 'Luxury', cat: 'luxury' },
  { focus: 'minimal aesthetic photography', label: 'Minimal', cat: 'minimal' },
  { focus: 'color mood aesthetic editorial', label: 'Mood', cat: 'mood' },
  { focus: 'fashion lifestyle editorial', label: 'Editorial', cat: 'editorial' },
];

const DESIGN_POOL: { focus: string; label: string; cat: string }[] = [
  { focus: 'fashion campaign design', label: 'Campaign', cat: 'campaign' },
  { focus: 'ecommerce banner design', label: 'Banner', cat: 'banner' },
  { focus: 'key visual design', label: 'Key visual', cat: 'keyvisual' },
  { focus: 'korean fashion promotion', label: 'Korean', cat: 'korean' },
  { focus: 'typography campaign layout', label: 'Typography', cat: 'typography' },
  { focus: '29cm editorial design', label: '29CM', cat: '29cm' },
  { focus: 'musinsa promotion design', label: 'Musinsa', cat: 'musinsa' },
  { focus: 'summer sale banner design', label: 'Sale', cat: 'sale' },
  { focus: 'behance graphic design trend', label: 'Trend', cat: 'trend' },
  { focus: 'minimal clean layout design', label: 'Minimal', cat: 'minimal' },
  { focus: 'shopping mall promotion banner', label: 'Commerce', cat: 'commerce' },
  { focus: 'graphic poster layout design', label: 'Graphic', cat: 'graphic' },
  { focus: 'cinematic ai campaign visual', label: 'AI', cat: 'ai' },
];

const OBJECT_POOL: { focus: string; label: string; cat: string }[] = [
  { focus: 'fashion 3d object', label: '3D', cat: '3d' },
  { focus: 'beauty 3d icon', label: 'Icon', cat: 'icon' },
  { focus: 'shopping icon set', label: 'Line', cat: 'line' },
  { focus: 'clay 3d object', label: 'Clay', cat: 'clay' },
  { focus: 'glossy product object', label: 'Glossy', cat: 'glossy' },
  { focus: 'glass icon object', label: 'Glass', cat: 'glass' },
  { focus: 'transparent 3d icon', label: 'Glass', cat: 'transparent' },
  { focus: 'promotion 3d element', label: '3D', cat: 'promo' },
  { focus: 'flat promotion icon', label: 'Flat', cat: 'flat' },
  { focus: '3d shopping object render', label: '3D', cat: 'shop' },
  { focus: 'fashion clay icon', label: 'Clay', cat: 'clay2' },
  { focus: 'glossy 3d object render', label: 'Glossy', cat: 'glossy2' },
  { focus: 'line icon minimal set', label: 'Line', cat: 'line2' },
];

const MOOD_FALLBACK = MOOD_POOL.map((p) => p.focus);
const DESIGN_FALLBACK = DESIGN_POOL.map((p) => p.focus);
const OBJECT_FALLBACK = OBJECT_POOL.map((p) => p.focus);

function baseParts(form: StudioFormState | undefined, rawQuery: string): string[] {
  if (form) {
    return [
      getEffectiveCampaign(form),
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
  return buildEnglishSearchQueryFromParts(parts.slice(0, 2), { suffix: '' }).trim();
}

function buildQuery(base: string, focus: string, index: number): string {
  const useFocusOnly = !base || index % 3 === 0;
  const q = useFocusOnly
    ? focus
    : `${base} ${focus}`.replace(/\s+/g, ' ').trim();
  return q.slice(0, 120);
}

function rotatePool<T>(pool: T[], offset: number): T[] {
  const o = offset % pool.length;
  return [...pool.slice(o), ...pool.slice(0, o)];
}

function poolForKind(kind: RefKind) {
  return kind === 'mood' ? MOOD_POOL : kind === 'design' ? DESIGN_POOL : OBJECT_POOL;
}

function fallbackForKind(kind: RefKind): string[] {
  return kind === 'mood' ? MOOD_FALLBACK : kind === 'design' ? DESIGN_FALLBACK : OBJECT_FALLBACK;
}

export function buildQueryPool(
  kind: RefKind,
  form: StudioFormState | undefined,
  rawQuery: string,
  batchOffset = 0,
  options?: { singleQuery?: string; batchSize?: number; focusOnly?: boolean }
): PoolQuery[] {
  if (options?.singleQuery) {
    return [
      {
        searchQuery: options.singleQuery.slice(0, 120),
        styleCategory: 'custom',
        styleLabel: 'Custom',
      },
    ];
  }

  const parts = baseParts(form, rawQuery);
  if (!parts.length && rawQuery.trim()) parts.push(rawQuery.trim());
  const base = options?.focusOnly ? '' : compactBase(parts);

  const pool = poolForKind(kind);
  const batchSize = options?.batchSize ?? pool.length;
  const rotated = rotatePool(pool, batchOffset);
  const seen = new Set<string>();
  const out: PoolQuery[] = [];

  rotated.forEach((item, i) => {
    const q = buildQuery(base, item.focus, options?.focusOnly ? i : batchOffset + i);
    if (seen.has(q)) return;
    seen.add(q);
    out.push({
      searchQuery: q,
      styleCategory: item.cat,
      styleLabel: item.label,
    });
  });

  return out.slice(0, batchSize);
}

export function buildFallbackQueryPool(
  kind: RefKind,
  batchOffset: number,
  count: number
): PoolQuery[] {
  const focuses = rotatePool(fallbackForKind(kind), batchOffset).slice(0, count);
  return focuses.map((focus, i) => ({
    searchQuery: focus,
    styleCategory: 'fallback',
    styleLabel: 'Fallback',
  }));
}

export function buildQueryPoolLabels(queries: PoolQuery[]): string {
  return [...new Set(queries.map((q) => q.styleLabel))].join(' · ');
}
