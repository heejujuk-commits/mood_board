import type { StudioFormState } from '@/lib/moodboard/types';
import { logCollect } from './collect-debug';
import { interleaveDesignPins } from './design-refs';
import { tagPinWithStyle } from './diversity';
import { buildObjectFocusQueries } from './object-refs';
import { interleaveObjectPins } from './object-refs';
import {
  buildFallbackQueryPool,
  buildQueryPool,
  buildQueryPoolLabels,
  PINS_PER_QUERY,
  QUERIES_PER_ROUND,
  TAB_PIN_MAX,
  TAB_PIN_MIN,
  type PoolQuery,
} from './query-pools';
import { searchPinterestQueriesSequential } from './scrape';
import type { PinterestPin, RefKind } from './types';
import { dedupePins, mergePins } from './utils';

export interface CollectTabOptions {
  form?: StudioFormState;
  excludeImageUrls?: string[];
  batchOffset?: number;
  loadMore?: boolean;
  singleQuery?: string;
  objectFocus?: string;
  existingPins?: PinterestPin[];
}

export interface CollectTabResult {
  pins: PinterestPin[];
  queryEn: string;
  source: 'pinterest' | 'fallback';
  message?: string;
}

function interleaveByQueryTag(pins: PinterestPin[]): PinterestPin[] {
  const buckets = new Map<string, PinterestPin[]>();
  for (const pin of pins) {
    const key = pin.styleLabel ?? 'other';
    const list = buckets.get(key) ?? [];
    list.push(pin);
    buckets.set(key, list);
  }
  const keys = [...buckets.keys()];
  if (keys.length <= 1) return pins;

  const out: PinterestPin[] = [];
  let round = 0;
  while (out.length < pins.length && round < pins.length * 3) {
    for (const key of keys) {
      const pool = buckets.get(key);
      if (pool?.length) out.push(pool.shift()!);
    }
    round++;
  }
  return out.length ? out : pins;
}

function tagFromPool(pin: PinterestPin, pq: PoolQuery, kind: RefKind): PinterestPin {
  return tagPinWithStyle({ ...pin, kind }, pq.styleCategory, pq.styleLabel);
}

function finalizeForTab(kind: RefKind, pins: PinterestPin[]): PinterestPin[] {
  const deduped = dedupePins(pins);
  if (kind === 'design') return interleaveDesignPins(deduped);
  if (kind === 'object') return interleaveObjectPins(deduped);
  return interleaveByQueryTag(deduped);
}

async function runQueryBatch(
  queries: PoolQuery[],
  kind: RefKind,
  options: {
    excludeImageUrls: string[];
    fallbackOffset: number;
  }
): Promise<{ pins: PinterestPin[]; source: 'pinterest' | 'fallback'; message?: string }> {
  if (!queries.length) {
    return { pins: [], source: 'pinterest' };
  }

  logCollect(kind, 'batch-start', {
    queries: queries.map((q) => ({ label: q.styleLabel, q: q.searchQuery.slice(0, 72) })),
    count: queries.length,
  });

  const { pins, batches, source, message } = await searchPinterestQueriesSequential(
    queries.map((q) => q.searchQuery),
    {
      limitPerQuery: PINS_PER_QUERY,
      scrollDepth: 7,
      excludeImageUrls: options.excludeImageUrls,
      maxTotal: TAB_PIN_MAX * 2,
      fallbackOffset: options.fallbackOffset,
      logKind: kind,
    }
  );

  const batchByQuery = new Map(batches.map((b) => [b.query, b.pins]));
  const tagged: PinterestPin[] = [];

  for (const pq of queries) {
    const raw = batchByQuery.get(pq.searchQuery) ?? [];
    const slice = raw.map((p) => tagFromPool(p, pq, kind));
    tagged.push(...slice);
    logCollect(kind, 'query-tagged', {
      label: pq.styleLabel,
      scraped: raw.length,
      tagged: slice.length,
    });
  }

  if (tagged.length < pins.length) {
    const last = queries[queries.length - 1] ?? queries[0];
    for (const p of pins) {
      if (tagged.some((t) => t.imageUrl === p.imageUrl)) continue;
      tagged.push(tagFromPool(p, last, kind));
    }
  }

  const beforeDedup = tagged.length;
  const deduped = dedupePins(tagged);
  logCollect(kind, 'batch-dedupe', {
    before: beforeDedup,
    after: deduped.length,
    mergedFromScrape: pins.length,
  });

  return { pins: deduped, source, message };
}

export async function collectPinsForTab(
  kind: RefKind,
  rawQuery: string,
  options: CollectTabOptions = {}
): Promise<CollectTabResult> {
  const {
    form,
    excludeImageUrls = [],
    batchOffset = 0,
    loadMore = false,
    singleQuery,
    objectFocus,
    existingPins = [],
  } = options;

  const baseExclude = loadMore
    ? [...existingPins.map((p) => p.imageUrl), ...excludeImageUrls]
    : excludeImageUrls;

  let merged: PinterestPin[] = loadMore ? [...existingPins] : [];
  let source: 'pinterest' | 'fallback' = 'pinterest';
  let message: string | undefined;
  let offset = batchOffset;
  let queryCursor = 0;
  let usedFallback = false;

  const fullPool = (): PoolQuery[] => {
    if (singleQuery) {
      return buildQueryPool(kind, form, rawQuery, offset, { singleQuery });
    }
    if (kind === 'object' && objectFocus) {
      return buildObjectFocusQueries(objectFocus, form, rawQuery).map((q) => ({
        searchQuery: q.searchQuery,
        styleCategory: q.tag.toLowerCase(),
        styleLabel: q.tag,
      }));
    }
    return buildQueryPool(kind, form, rawQuery, offset);
  };

  const pool = fullPool();
  logCollect(kind, 'pool', {
    total: pool.length,
    labels: buildQueryPoolLabels(pool),
  });

  while (merged.length < TAB_PIN_MIN && queryCursor < pool.length) {
    const batchQueries = pool.slice(queryCursor, queryCursor + QUERIES_PER_ROUND);
    if (!batchQueries.length) break;

    const result = await runQueryBatch(batchQueries, kind, {
      excludeImageUrls: [...baseExclude, ...merged.map((p) => p.imageUrl)],
      fallbackOffset: offset + merged.length,
    });

    const beforeMerge = merged.length;
    merged = mergePins(merged, result.pins);
    logCollect(kind, 'merge', {
      before: beforeMerge,
      added: result.pins.length,
      after: merged.length,
    });

    if (result.source === 'pinterest') source = 'pinterest';
    if (result.message) message = result.message;

    queryCursor += batchQueries.length;
    offset += batchQueries.length;

    if (merged.length >= TAB_PIN_MIN) break;
  }

  if (merged.length < TAB_PIN_MIN && !usedFallback && !singleQuery) {
    usedFallback = true;
    const fallback = buildFallbackQueryPool(kind, offset, QUERIES_PER_ROUND);
    logCollect(kind, 'fallback-pool', { count: fallback.length });

    const result = await runQueryBatch(fallback, kind, {
      excludeImageUrls: [...baseExclude, ...merged.map((p) => p.imageUrl)],
      fallbackOffset: offset + merged.length,
    });
    merged = mergePins(merged, result.pins);
    if (result.source === 'pinterest') source = 'pinterest';
    if (result.message) message = result.message;
  }

  const beforeFinalize = merged.length;
  merged = finalizeForTab(kind, merged);
  logCollect(kind, 'finalize', { before: beforeFinalize, after: merged.length });

  const maxAllowed = loadMore
    ? Math.min(existingPins.length + TAB_PIN_MAX, 40)
    : TAB_PIN_MAX;
  merged = merged.slice(0, maxAllowed);

  logCollect(kind, 'done', { final: merged.length, target: TAB_PIN_MIN, max: TAB_PIN_MAX });

  const queryEn = singleQuery
    ? singleQuery
    : objectFocus
      ? `${objectFocus} · ${buildQueryPoolLabels(pool)}`
      : buildQueryPoolLabels(pool);

  return {
    pins: merged,
    queryEn,
    source,
    message:
      merged.length < TAB_PIN_MIN && merged.length > 0
        ? `레퍼런스 ${merged.length}개를 수집했습니다. 더 찾아보기로 추가할 수 있습니다.`
        : message,
  };
}
