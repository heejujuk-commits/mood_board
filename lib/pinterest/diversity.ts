import { hashString, dedupePins } from './utils';
import type { PinterestPin } from './types';

/** AI 큐레이터 자동 다양성 (UI 슬라이더 없음) */
export const CURATOR_DIVERSITY = 62;

function layoutBucket(pin: PinterestPin): 'portrait' | 'square' | 'wide' {
  if (!pin.width || !pin.height) return 'square';
  const r = pin.width / pin.height;
  if (r < 0.82) return 'portrait';
  if (r > 1.35) return 'wide';
  return 'square';
}

function titleFingerprint(title: string): string {
  const t = title.toLowerCase();
  const tags: string[] = [];
  if (/editorial|magazine|vogue|lookbook/.test(t)) tags.push('editorial');
  if (/model|portrait|face|beauty shoot|headshot/.test(t)) tags.push('model');
  if (/typography|type|font|letter/.test(t)) tags.push('type');
  if (/banner|promo|sale|commerce|shop|ecommerce/.test(t)) tags.push('commerce');
  if (/minimal|clean|white space/.test(t)) tags.push('minimal');
  if (/graphic|poster|layout/.test(t)) tags.push('graphic');
  if (/luxury|premium|gold/.test(t)) tags.push('luxury');
  if (/y2k|retro|neon/.test(t)) tags.push('y2k');
  if (/ai|midjourney|3d render|futur/.test(t)) tags.push('ai');
  if (/korean|seoul|k-/.test(t)) tags.push('korean');
  return tags.join('|') || 'generic';
}

function pinSignature(pin: PinterestPin): string {
  const cat = pin.styleCategory ?? pin.styleLabel ?? 'unknown';
  const layout = layoutBucket(pin);
  const fp = titleFingerprint(pin.title);
  const color = String(hashString(pin.imageUrl) % 12);
  return `${cat}:${layout}:${fp}:${color}`;
}

function colorBucket(pin: PinterestPin): string {
  return String(hashString(pin.imageUrl + pin.title) % 10);
}

function mixKey(pin: PinterestPin): string {
  return pin.styleLabel ?? pin.styleCategory ?? 'other';
}

function limitPortraitAndModel(pins: PinterestPin[]): PinterestPin[] {
  const maxPortraitRatio = 0.42;
  const out: PinterestPin[] = [];
  let portraits = 0;
  let modelStreak = 0;

  for (const pin of pins) {
    const isPortrait = layoutBucket(pin) === 'portrait';
    const fp = titleFingerprint(pin.title);
    const isModel = fp.includes('model') || fp.includes('editorial');

    if (isPortrait || isModel) {
      const ratio = out.length ? portraits / Math.max(out.length, 1) : 0;
      if (ratio >= maxPortraitRatio && isPortrait) continue;
      if (isModel) {
        modelStreak++;
        if (modelStreak > 2) continue;
      } else {
        modelStreak = 0;
      }
      if (isPortrait) portraits++;
    } else {
      modelStreak = 0;
    }
    out.push(pin);
  }
  return out.length ? out : pins;
}

function limitSimilarSignatures(pins: PinterestPin[]): PinterestPin[] {
  const seen = new Map<string, number>();
  const maxPerSig = 2;

  return pins.filter((pin) => {
    const sig = pinSignature(pin);
    const n = seen.get(sig) ?? 0;
    if (n >= maxPerSig) return false;
    seen.set(sig, n + 1);
    return true;
  });
}

function interleaveByMixKey(pins: PinterestPin[]): PinterestPin[] {
  if (pins.length < 4) return pins;

  const buckets = new Map<string, PinterestPin[]>();
  for (const pin of pins) {
    const key = mixKey(pin);
    const list = buckets.get(key) ?? [];
    list.push(pin);
    buckets.set(key, list);
  }

  if (buckets.size <= 1) return pins;

  const keys = [...buckets.keys()];
  const out: PinterestPin[] = [];
  let idx = 0;
  let guard = 0;

  while (out.length < pins.length && guard < pins.length * 4) {
    guard++;
    const key = keys[idx % keys.length];
    const bucket = buckets.get(key);
    if (bucket?.length) {
      out.push(bucket.shift()!);
    }
    idx++;
    if ([...buckets.values()].every((b) => b.length === 0)) break;
  }

  return out.length ? out : pins;
}

function preventRuns(
  pins: PinterestPin[],
  maxRun: number,
  getKey: (pin: PinterestPin) => string
): PinterestPin[] {
  if (pins.length < 3 || maxRun < 2) return pins;

  const out: PinterestPin[] = [];
  const pool = [...pins];

  while (pool.length) {
    let picked = -1;
    for (let i = 0; i < pool.length; i++) {
      const key = getKey(pool[i]);
      let run = 1;
      for (let j = out.length - 1; j >= 0 && j >= out.length - maxRun; j--) {
        if (getKey(out[j]) === key) run++;
        else break;
      }
      if (run <= maxRun) {
        picked = i;
        break;
      }
    }
    if (picked < 0) picked = 0;
    out.push(pool.splice(picked, 1)[0]);
  }

  return out;
}

export function tagPinWithStyle(
  pin: PinterestPin,
  styleCategory: string,
  styleLabel: string
): PinterestPin {
  return {
    ...pin,
    styleCategory,
    styleLabel,
  };
}

/** 컬러·구도·모델컷·스타일 믹스를 자동 분산하는 큐레이터 파이프라인 */
export function applyDiversityPipeline(pins: PinterestPin[]): PinterestPin[] {
  if (!pins.length) return [];

  let result = dedupePins(pins);
  result = limitSimilarSignatures(result);
  result = limitPortraitAndModel(result);
  result = interleaveByMixKey(result);
  result = preventRuns(result, 2, (p) => mixKey(p));
  result = preventRuns(result, 2, colorBucket);

  return result;
}

export function groupPinsForDisplay(
  pins: PinterestPin[]
): { groupId: string; label: string; pins: PinterestPin[] }[] {
  const map = new Map<string, PinterestPin[]>();

  for (const pin of pins) {
    const label = pin.styleLabel ?? '기타';
    const list = map.get(label) ?? [];
    list.push(pin);
    map.set(label, list);
  }

  return [...map.entries()].map(([label, groupPins]) => ({
    groupId: label,
    label,
    pins: groupPins,
  }));
}
