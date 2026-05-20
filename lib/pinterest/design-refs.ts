import type { StudioFormState } from '@/lib/moodboard/types';
import { parseKeywords } from '@/lib/moodboard/generate';
import { COMMERCE_PINTEREST_REFS } from './commerce-refs';
import { AI_STYLE_VARIANTS } from './style-engine';
import { buildEnglishSearchQueryFromParts } from './keywords';
import { dedupePins } from './utils';
import type { PinterestPin } from './types';

export type DesignStyleTag =
  | 'Banner'
  | 'Key visual'
  | 'Typography'
  | 'Trend'
  | 'AI'
  | 'Minimal'
  | 'Luxury'
  | 'Graphic'
  | '29CM'
  | 'Musinsa'
  | 'Commerce'
  | 'Glossy'
  | 'Typo';

type TermGroup =
  | 'banner'
  | 'keyvisual'
  | 'typography'
  | 'trend'
  | 'ai'
  | 'style'
  | 'commerce';

export interface DesignRefTerm {
  id: string;
  focus: string;
  group: TermGroup;
  tag: DesignStyleTag;
}

const GROUP_TO_TAG: Record<TermGroup, DesignStyleTag> = {
  banner: 'Banner',
  keyvisual: 'Key visual',
  typography: 'Typography',
  trend: 'Trend',
  ai: 'AI',
  style: 'Minimal',
  commerce: 'Commerce',
};

function term(id: string, focus: string, group: TermGroup, tag?: DesignStyleTag): DesignRefTerm {
  return { id, focus, group, tag: tag ?? GROUP_TO_TAG[group] };
}

const DESIGN_REF_TERMS: DesignRefTerm[] = [
  term('banner', 'promotion banner layout design', 'banner'),
  term('kv', 'campaign key visual design', 'keyvisual'),
  term('sale-banner', 'sale promotion banner graphic', 'banner', 'Banner'),
  term('typo', 'typography key visual poster', 'typography', 'Typo'),
  term('type-poster', 'fashion typography poster design', 'typography', 'Typography'),
  term('trend-behance', 'behance graphic design trend', 'trend'),
  term('trend-brutal', 'brutalist graphic design layout', 'trend'),
  term('trend-layout', 'modern experimental layout design', 'trend'),
  term('minimal', 'minimal clean layout design', 'style', 'Minimal'),
  term('luxury', 'luxury beauty campaign aesthetic', 'style', 'Luxury'),
  term('graphic', 'graphic poster layout design', 'style', 'Graphic'),
  ...COMMERCE_PINTEREST_REFS.map((r) =>
    term(
      `commerce-${r.id}`,
      r.focus,
      'commerce',
      (r.label === '29CM' ? '29CM' : r.label === 'Musinsa' ? 'Musinsa' : 'Commerce') as DesignStyleTag
    )
  ),
  ...AI_STYLE_VARIANTS.map((v) => term(`ai-${v.id}`, v.focus, 'ai', 'AI')),
];

const DESIGN_BUCKETS: DesignStyleTag[] = [
  'Banner',
  'Key visual',
  'Commerce',
  '29CM',
  'Musinsa',
  'Typography',
  'Typo',
  'Trend',
  'AI',
  'Minimal',
  'Luxury',
  'Graphic',
  'Glossy',
];

export interface DesignEngineQuery {
  designTag: DesignStyleTag;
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

function termsByTag(): Record<DesignStyleTag, DesignRefTerm[]> {
  const map = {} as Record<DesignStyleTag, DesignRefTerm[]>;
  for (const tag of DESIGN_BUCKETS) map[tag] = [];
  for (const t of DESIGN_REF_TERMS) {
    if (!map[t.tag]) map[t.tag] = [];
    map[t.tag].push(t);
  }
  return map;
}

export function buildDesignRefSearchQueries(
  form: StudioFormState | undefined,
  rawQuery: string,
  options?: { batchOffset?: number; batchSize?: number }
): DesignEngineQuery[] {
  const batchOffset = options?.batchOffset ?? 0;
  const batchSize = options?.batchSize ?? 8;
  const base = compactBase(baseParts(form, rawQuery));
  const byTag = termsByTag();
  const queries: DesignEngineQuery[] = [];
  const seen = new Set<string>();

  const push = (tag: DesignStyleTag, focus: string) => {
    const q = (base ? `${base} ${focus}` : focus).replace(/\s+/g, ' ').trim().slice(0, 120);
    if (seen.has(q)) return;
    seen.add(q);
    queries.push({ designTag: tag, searchQuery: q });
  };

  let round = 0;
  while (queries.length < batchSize && round < 14) {
    for (const tag of DESIGN_BUCKETS) {
      const pool = byTag[tag];
      if (!pool?.length) continue;
      const idx = (batchOffset + round) % pool.length;
      push(tag, pool[idx].focus);
      if (queries.length >= batchSize) break;
    }
    round++;
  }

  return queries;
}

export function interleaveDesignPins(pins: PinterestPin[]): PinterestPin[] {
  const deduped = dedupePins(pins);
  const buckets = new Map<string, PinterestPin[]>();

  for (const pin of deduped) {
    const tag = pin.styleLabel ?? 'other';
    const list = buckets.get(tag) ?? [];
    list.push(pin);
    buckets.set(tag, list);
  }

  const tags = [...buckets.keys()];
  if (tags.length <= 1) return deduped;

  const out: PinterestPin[] = [];
  const maxRun = 3;
  let round = 0;

  while (out.length < deduped.length && round < deduped.length * 3) {
    for (const tag of tags) {
      const pool = buckets.get(tag);
      if (!pool?.length) continue;

      let pickIdx = 0;
      for (let i = 0; i < pool.length; i++) {
        let run = 1;
        for (let j = out.length - 1; j >= 0 && j >= out.length - maxRun; j--) {
          if (out[j].styleLabel === tag) run++;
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
