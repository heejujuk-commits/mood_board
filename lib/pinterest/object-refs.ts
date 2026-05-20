import type { StudioFormState } from '@/lib/moodboard/types';
import type { PinterestPin } from './types';
import { parseKeywords } from '@/lib/moodboard/generate';
import { buildEnglishSearchQueryFromParts } from './keywords';
import { dedupePins } from './utils';

export type ObjectStyleTag = '3D' | 'Icon' | 'Clay' | 'Glossy' | 'Glass' | 'Line' | 'Flat';

type TermGroup = 'icon' | '3d' | 'clay' | 'glossy' | 'glass' | 'line' | 'flat';

export interface ObjectRefTerm {
  id: string;
  label: string;
  focus: string;
  group: TermGroup;
  tag: ObjectStyleTag;
}

const GROUP_TO_TAG: Record<TermGroup, ObjectStyleTag> = {
  icon: 'Icon',
  '3d': '3D',
  clay: 'Clay',
  glossy: 'Glossy',
  glass: 'Glass',
  line: 'Line',
  flat: 'Flat',
};

function term(id: string, label: string, focus: string, group: TermGroup): ObjectRefTerm {
  return { id, label, focus, group, tag: GROUP_TO_TAG[group] };
}

export const OBJECT_REF_TERMS: ObjectRefTerm[] = [
  term('promo-icon', 'Promo', 'promo icon set', 'icon'),
  term('shopping-icon', 'Shopping', 'shopping icon set', 'icon'),
  term('sale-icon', 'Sale', 'sale discount icon', 'icon'),
  term('fashion-icon', 'Fashion', 'fashion icon set', 'icon'),
  term('beauty-icon', 'Beauty', 'beauty cosmetic icon', 'icon'),
  term('line-icon', 'Line', 'line icon minimal', 'line'),
  term('flat-icon', 'Flat', 'flat promotion icon', 'flat'),
  term('3d-icon', '3D Icon', '3d icon render', 'icon'),
  term('clay-icon', 'Clay Icon', 'fashion clay icon', 'clay'),
  term('glass-icon', 'Glass Icon', 'glass icon 3d transparent', 'glass'),
  term('3d-shopping', '3D Shop', '3d shopping object render', '3d'),
  term('3d-fashion', '3D Fashion', 'summer fashion 3d object', '3d'),
  term('3d-beauty', '3D Beauty', 'beauty glossy 3d', '3d'),
  term('3d-gift', '3D Gift', '3d gift box present', '3d'),
  term('3d-coupon', '3D Coupon', 'glass coupon object', '3d'),
  term('3d-coin', '3D Coin', '3d coin reward', '3d'),
  term('3d-ribbon', '3D Ribbon', '3d ribbon bow', '3d'),
  term('clay-3d', 'Clay 3D', 'clay 3d object cute', 'clay'),
  term('glossy-3d', 'Glossy', 'glossy 3d object render', 'glossy'),
  term('transparent-3d', 'Transparent', 'transparent background 3d object png', '3d'),
];

const STYLE_BUCKETS: ObjectStyleTag[] = ['3D', 'Icon', 'Clay', 'Glossy', 'Glass', 'Line', 'Flat'];

const KO_OBJECT_EN: Record<string, string> = {
  핸드백: 'handbag',
  선글라스: 'sunglasses',
  패키지: 'package box',
  패브릭: 'fabric textile',
  립스틱: 'lipstick',
  스킨케어: 'skincare bottle',
  스니커즈: 'sneakers',
  아우터: 'jacket',
  커피: 'coffee cup',
  디저트: 'dessert',
  꽃: 'flower',
  리본: 'ribbon',
  선물: 'gift',
  쿠폰: 'coupon',
  코인: 'coin',
};

const SEASON_OBJECT_HINTS: Record<string, { focus: string; tag: ObjectStyleTag }[]> = {
  여름: [
    { focus: 'summer fashion 3d object', tag: '3D' },
    { focus: 'beach shopping icon', tag: 'Icon' },
  ],
  겨울: [
    { focus: 'winter gift box 3d', tag: '3D' },
    { focus: 'snowflake line icon', tag: 'Line' },
  ],
};

const CATEGORY_OBJECT_HINTS: Record<string, { focus: string; tag: ObjectStyleTag }[]> = {
  패션: [
    { focus: 'fashion clay icon', tag: 'Clay' },
    { focus: 'handbag 3d object', tag: '3D' },
  ],
  뷰티: [
    { focus: 'beauty glossy 3d', tag: 'Glossy' },
    { focus: 'lipstick 3d icon', tag: '3D' },
  ],
  식품: [{ focus: 'food 3d object render', tag: '3D' }],
};

const KEYWORD_OBJECT_HINTS: Record<string, { focus: string; tag: ObjectStyleTag }[]> = {
  여름: [{ focus: 'summer fashion 3d object', tag: '3D' }],
  바캉스: [{ focus: 'vacation 3d icon set', tag: 'Icon' }],
  fashion: [{ focus: 'fashion clay icon', tag: 'Clay' }],
  beauty: [{ focus: 'beauty glossy 3d', tag: 'Glossy' }],
};

function baseParts(form: StudioFormState | undefined, rawQuery: string): string[] {
  if (form) {
    return [
      form.campaign,
      ...parseKeywords(form.keywords),
      ...form.season.slice(0, 1),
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

export function objectNameToEnglish(name: string): string {
  const trimmed = name.trim();
  if (KO_OBJECT_EN[trimmed]) return KO_OBJECT_EN[trimmed];
  if (/^[a-zA-Z0-9\s-]+$/.test(trimmed)) return trimmed;
  return trimmed;
}

function buildContextualQueries(
  form: StudioFormState | undefined,
  rawQuery: string
): { tag: ObjectStyleTag; focus: string }[] {
  const parts = baseParts(form, rawQuery);
  const keywords = form ? parseKeywords(form.keywords) : parts;
  const blob = [...keywords, ...parts].join(' ').toLowerCase();
  const out: { tag: ObjectStyleTag; focus: string }[] = [];
  const seen = new Set<string>();

  const add = (tag: ObjectStyleTag, focus: string) => {
    const key = focus.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ tag, focus });
  };

  for (const [kw, hints] of Object.entries(KEYWORD_OBJECT_HINTS)) {
    if (blob.includes(kw)) {
      for (const h of hints) add(h.tag, h.focus);
    }
  }
  for (const s of form?.season ?? []) {
    for (const h of SEASON_OBJECT_HINTS[s] ?? []) add(h.tag, h.focus);
  }
  for (const c of form?.category ?? []) {
    for (const h of CATEGORY_OBJECT_HINTS[c] ?? []) add(h.tag, h.focus);
  }
  for (const kw of keywords) {
    const en = KO_OBJECT_EN[kw] ?? (/^[a-zA-Z]/.test(kw) ? kw : '');
    if (en) add('3D', `${en} 3d object`);
  }

  return out.slice(0, 6);
}

export function buildObjectFocusQueries(
  objectName: string,
  form: StudioFormState | undefined,
  rawQuery: string
): { tag: ObjectStyleTag; focus: string; searchQuery: string }[] {
  const en = objectNameToEnglish(objectName);
  const base = compactBase(baseParts(form, rawQuery));
  const specs = [
    { tag: '3D' as const, focus: `${en} 3d object render` },
    { tag: 'Icon' as const, focus: `${en} 3d icon set` },
    { tag: 'Clay' as const, focus: `${en} clay 3d object` },
    { tag: 'Glossy' as const, focus: `${en} glossy 3d` },
  ];
  return specs.map((s) => ({
    ...s,
    searchQuery: (base ? `${base} ${s.focus}` : s.focus).replace(/\s+/g, ' ').trim().slice(0, 120),
  }));
}

export interface ObjectEngineQuery {
  objectTag: ObjectStyleTag;
  searchQuery: string;
}

function termsByTag(): Record<ObjectStyleTag, ObjectRefTerm[]> {
  const map = {} as Record<ObjectStyleTag, ObjectRefTerm[]>;
  for (const tag of STYLE_BUCKETS) map[tag] = [];
  for (const t of OBJECT_REF_TERMS) {
    map[t.tag].push(t);
  }
  return map;
}

/** 스타일별 균형 배치로 검색 쿼리 생성 (필터 탭 없음) */
export function buildObjectRefSearchQueries(
  form: StudioFormState | undefined,
  rawQuery: string,
  options?: { focusObject?: string; batchOffset?: number; batchSize?: number }
): ObjectEngineQuery[] {
  const batchOffset = options?.batchOffset ?? 0;
  const batchSize = options?.batchSize ?? 7;
  const base = compactBase(baseParts(form, rawQuery));

  if (options?.focusObject) {
    return buildObjectFocusQueries(options.focusObject, form, rawQuery).map((q) => ({
      objectTag: q.tag,
      searchQuery: q.searchQuery,
    }));
  }

  const byTag = termsByTag();
  const contextual = buildContextualQueries(form, rawQuery);
  const queries: ObjectEngineQuery[] = [];
  const seen = new Set<string>();

  const push = (tag: ObjectStyleTag, focus: string) => {
    const q = (base ? `${base} ${focus}` : focus).replace(/\s+/g, ' ').trim().slice(0, 120);
    if (seen.has(q)) return;
    seen.add(q);
    queries.push({ objectTag: tag, searchQuery: q });
  };

  for (let i = 0; i < Math.min(2, contextual.length); i++) {
    const ctx = contextual[(batchOffset + i) % contextual.length];
    if (ctx) push(ctx.tag, ctx.focus);
  }

  let round = 0;
  while (queries.length < batchSize && round < 12) {
    for (const tag of STYLE_BUCKETS) {
      const pool = byTag[tag];
      if (!pool.length) continue;
      const idx = (batchOffset + round) % pool.length;
      push(tag, pool[idx].focus);
      if (queries.length >= batchSize) break;
    }
    round++;
  }

  return queries;
}

/** 스타일이 고르게 섞이도록 인터리브 */
export function interleaveObjectPins(pins: PinterestPin[]): PinterestPin[] {
  const deduped = dedupePins(pins);
  const buckets = new Map<ObjectStyleTag, PinterestPin[]>();

  for (const pin of deduped) {
    const tag = (pin.styleLabel as ObjectStyleTag) ?? '3D';
    const list = buckets.get(tag) ?? [];
    list.push(pin);
    buckets.set(tag, list);
  }

  const tags = STYLE_BUCKETS.filter((t) => (buckets.get(t)?.length ?? 0) > 0);
  if (tags.length <= 1) return deduped;

  const out: PinterestPin[] = [];
  let round = 0;
  const maxRun = 3;

  while (out.length < deduped.length && round < deduped.length * 3) {
    for (const tag of tags) {
      const pool = buckets.get(tag);
      if (!pool?.length) continue;

      let pickIdx = 0;
      for (let i = 0; i < pool.length; i++) {
        let run = 1;
        for (let j = out.length - 1; j >= 0 && j >= out.length - maxRun; j--) {
          if ((out[j].styleLabel as string) === tag) run++;
        }
        if (run <= maxRun) {
          pickIdx = i;
          break;
        }
      }

      const [pin] = pool.splice(pickIdx, 1);
      out.push(pin);
    }
    round++;
  }

  return out.length ? out : deduped;
}

export function buildSimilarObjectQuery(pin: PinterestPin, rawQuery: string): string {
  const hint = pin.title.split(/[·|,]/)[0]?.trim() || pin.styleLabel || 'object';
  const en = objectNameToEnglish(hint);
  const tag = (pin.styleLabel as string) ?? '3d';
  const base = rawQuery.trim().slice(0, 40);
  const suffix =
    tag === 'Clay'
      ? 'clay 3d object'
      : tag === 'Line'
        ? 'line icon'
        : tag === 'Glass'
          ? 'glass 3d object'
          : `${en} 3d object icon`;
  const q = base ? `${base} ${suffix} similar` : `${suffix} similar`;
  return q.replace(/\s+/g, ' ').trim().slice(0, 120);
}
