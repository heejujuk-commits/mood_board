import type { PinterestPin } from './types';
import { hashString } from './utils';

const HEIGHTS = [320, 380, 420, 280, 360, 400, 300, 450];

export function getFallbackPins(
  searchQuery: string,
  limit = 12,
  offset = 0,
  excludeKeys: string[] = []
): PinterestPin[] {
  const exclude = new Set(excludeKeys);
  const seed = hashString(searchQuery) + offset;
  const q = encodeURIComponent(searchQuery);
  const out: PinterestPin[] = [];
  let i = offset;

  while (out.length < limit && i < offset + limit * 3) {
    const w = 360;
    const h = HEIGHTS[i % HEIGHTS.length];
    const imageUrl = `https://picsum.photos/seed/pin${seed + i}/${w}/${h}`;
    const key = imageUrl.split('?')[0];
    if (!exclude.has(key)) {
      out.push({
        imageUrl,
        sourceUrl: `https://www.pinterest.com/search/pins/?q=${q}`,
        title: `${searchQuery} · 레퍼런스 ${out.length + 1}`,
        width: w,
        height: h,
      });
    }
    i += 1;
  }

  return out;
}
