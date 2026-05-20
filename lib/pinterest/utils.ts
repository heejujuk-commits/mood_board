export function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function upgradePinimgUrl(url: string): string {
  if (!url?.includes('pinimg.com')) return url;
  let u = url.split('?')[0];
  u = u.replace(/\/\d+x\d*\//, '/564x/');
  u = u.replace(/\/\d+x\//, '/564x/');
  if (/\/236x|\/60x|\/75x|\/170x/.test(u)) {
    u = u.replace(/\/\d+x\d*\//, '/564x/').replace(/\/\d+x\//, '/564x/');
  }
  return u;
}

export function normalizeImageKey(url: string): string {
  return url.split('?')[0];
}

export function normalizeSourceKey(url: string): string {
  const m = url.match(/\/pin\/(\d+)/);
  return m ? m[1] : url.split('?')[0];
}

/** imageUrl + sourceUrl(pin id)만 — 제목 유사도 제거는 하지 않음 */
export function dedupePins<T extends { imageUrl: string; sourceUrl?: string }>(pins: T[]): T[] {
  const seenImg = new Set<string>();
  const seenPin = new Set<string>();

  return pins.filter((p) => {
    const imgKey = normalizeImageKey(p.imageUrl);
    if (seenImg.has(imgKey)) return false;

    const pinId = p.sourceUrl?.match(/\/pin\/(\d+)/)?.[1];
    if (pinId && seenPin.has(pinId)) return false;

    seenImg.add(imgKey);
    if (pinId) seenPin.add(pinId);
    return true;
  });
}

export function mergePins<T extends { imageUrl: string; sourceUrl?: string }>(
  existing: T[],
  incoming: T[]
): T[] {
  return dedupePins([...existing, ...incoming]);
}
