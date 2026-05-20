import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { logCollect } from './collect-debug';
import { getFallbackPins } from './fallback';
import type { PinterestPin, RefKind } from './types';
import { dedupePins, normalizeImageKey, upgradePinimgUrl } from './utils';

export const TAB_PIN_MAX = 20;
export const PINS_PER_QUERY_DEFAULT = 5;
const SCRAPE_TIMEOUT_MS = 35_000;
const PAGE_NAV_TIMEOUT_MS = 32_000;

export interface SearchPinsOptions {
  limit?: number;
  scrollDepth?: number;
  excludeImageUrls?: string[];
  fallbackOffset?: number;
}

export interface SequentialQueryResult {
  query: string;
  pins: PinterestPin[];
}

let browserPromise: Promise<Browser> | null = null;

async function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
    browserPromise = chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
  }
  return browserPromise;
}

async function createContext(): Promise<BrowserContext> {
  const browser = await getBrowser();
  return browser.newContext({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    locale: 'en-US',
    viewport: { width: 1280, height: 900 },
  });
}

async function scrollAndWait(page: Page, scrollDepth: number): Promise<void> {
  await page.waitForTimeout(2400);
  const passes = Math.min(Math.max(scrollDepth, 5), 8);
  for (let i = 0; i < passes; i++) {
    await page.evaluate(() => {
      window.scrollBy(0, window.innerHeight * 0.9);
    });
    await page.waitForTimeout(1000 + i * 200);
    await page
      .waitForFunction(
        () =>
          document.querySelectorAll(
            'img[src*="pinimg.com"], img[data-src*="pinimg.com"], img[srcset*="pinimg.com"]'
          ).length > 6,
        { timeout: 5000 }
      )
      .catch(() => undefined);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(700);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.35));
  await page.waitForTimeout(900);
}

export async function scrapePinsOnPage(
  page: Page,
  searchQuery: string,
  options: SearchPinsOptions = {}
): Promise<PinterestPin[]> {
  const {
    limit = PINS_PER_QUERY_DEFAULT,
    scrollDepth = 6,
    excludeImageUrls = [],
  } = options;

  const safeLimit = Math.min(Math.max(limit, 1), TAB_PIN_MAX);
  const excludeKeys = excludeImageUrls.map(normalizeImageKey);
  const excludeSet = new Set(excludeKeys);
  const fetchLimit = safeLimit + excludeSet.size + 16;

  const url = `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(searchQuery)}`;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: PAGE_NAV_TIMEOUT_MS });
  await scrollAndWait(page, scrollDepth);

  const pins = await page.evaluate(
    ({ max, excluded }) => {
      type Raw = {
        imageUrl: string;
        sourceUrl: string;
        title: string;
        width: number;
        height: number;
      };

      const pickUrl = (img: HTMLImageElement): string | null => {
        const fromSrcset = (() => {
          const ss = img.getAttribute('srcset');
          if (!ss) return null;
          let best: { url: string; w: number } | null = null;
          for (const part of ss.split(',')) {
            const bits = part.trim().split(/\s+/);
            const u = bits[0];
            const w = bits[1]?.endsWith('w') ? parseInt(bits[1], 10) : 0;
            if (!u?.includes('pinimg.com')) continue;
            if (!best || w > best.w) best = { url: u, w };
          }
          return best?.url ?? null;
        })();

        const candidates = [
          fromSrcset,
          img.currentSrc,
          img.src,
          img.getAttribute('data-src'),
          img.getAttribute('data-lazy-src'),
          img.getAttribute('data-lazy'),
        ].filter(Boolean) as string[];

        for (const c of candidates) {
          if (c.includes('pinimg.com')) return c.split('?')[0];
        }
        return null;
      };

      const out: Raw[] = [];
      const seenImg = new Set<string>(excluded);
      const seenPin = new Set<string>();

      const add = (
        imageUrl: string | null,
        sourceUrl: string,
        title: string,
        w: number,
        h: number
      ) => {
        if (!imageUrl || !imageUrl.includes('pinimg.com')) return;
        const key = imageUrl.split('?')[0];
        if (seenImg.has(key)) return;
        const pinId = (sourceUrl.match(/\/pin\/(\d+)/) || [])[1];
        if (pinId && seenPin.has(pinId)) return;
        seenImg.add(key);
        if (pinId) seenPin.add(pinId);
        out.push({
          imageUrl: key,
          sourceUrl,
          title: title || 'Pinterest pin',
          width: w > 0 ? w : 564,
          height: h > 0 ? h : 846,
        });
      };

      document.querySelectorAll('a[href*="/pin/"]').forEach((anchor) => {
        if (out.length >= max) return;
        const href = (anchor as HTMLAnchorElement).href;
        const img =
          anchor.querySelector(
            'img[src*="pinimg.com"], img[data-src*="pinimg.com"], img[srcset*="pinimg.com"]'
          ) ||
          anchor.parentElement?.querySelector(
            'img[src*="pinimg.com"], img[data-src*="pinimg.com"], img[srcset*="pinimg.com"]'
          );
        if (!img) return;
        const el = img as HTMLImageElement;
        const src = pickUrl(el);
        add(src, href, el.alt || anchor.getAttribute('aria-label') || '', el.naturalWidth, el.naturalHeight);
      });

      if (out.length < max) {
        document
          .querySelectorAll(
            'img[src*="pinimg.com"], img[data-src*="pinimg.com"], img[srcset*="pinimg.com"]'
          )
          .forEach((img) => {
            if (out.length >= max) return;
            const el = img as HTMLImageElement;
            const src = pickUrl(el);
            const link = el.closest('a[href*="/pin/"]') as HTMLAnchorElement | null;
            add(
              src,
              link?.href || 'https://www.pinterest.com/search/pins/',
              el.alt || '',
              el.naturalWidth,
              el.naturalHeight
            );
          });
      }

      return out;
    },
    { max: fetchLimit, excluded: excludeKeys }
  );

  return dedupePins(
    pins
      .filter((p) => !excludeSet.has(normalizeImageKey(p.imageUrl)))
      .map((p) => ({
        ...p,
        imageUrl: upgradePinimgUrl(p.imageUrl),
        width: p.width > 0 ? p.width : 564,
        height: p.height > 0 ? p.height : 846,
      }))
  ).slice(0, safeLimit);
}

export async function searchPinterestPins(
  searchQuery: string,
  options: SearchPinsOptions = {}
): Promise<{ pins: PinterestPin[]; source: 'pinterest' | 'fallback'; message?: string }> {
  const {
    limit = PINS_PER_QUERY_DEFAULT,
    scrollDepth = 6,
    excludeImageUrls = [],
    fallbackOffset = 0,
  } = options;

  const safeLimit = Math.min(Math.max(limit, 1), TAB_PIN_MAX);
  const excludeKeys = excludeImageUrls.map(normalizeImageKey);

  let context: BrowserContext | null = null;
  try {
    context = await createContext();
    const page = await context.newPage();
    page.setDefaultTimeout(SCRAPE_TIMEOUT_MS);

    const normalized = await scrapePinsOnPage(page, searchQuery, {
      limit: safeLimit,
      scrollDepth,
      excludeImageUrls,
    });

    if (normalized.length >= 1) {
      return { pins: normalized, source: 'pinterest' };
    }
    throw new Error('Insufficient pins collected');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Pinterest 검색에 실패했습니다';
    return {
      pins: getFallbackPins(searchQuery, safeLimit, fallbackOffset, excludeKeys),
      source: 'fallback',
      message,
    };
  } finally {
    await context?.close().catch(() => undefined);
  }
}

/** 여러 검색어를 한 브라우저 세션에서 순차 수집 — query별 배치 반환 */
export async function searchPinterestQueriesSequential(
  searchQueries: string[],
  options: {
    limitPerQuery?: number;
    scrollDepth?: number;
    excludeImageUrls?: string[];
    maxTotal?: number;
    fallbackOffset?: number;
    logKind?: RefKind;
  } = {}
): Promise<{
  pins: PinterestPin[];
  batches: SequentialQueryResult[];
  source: 'pinterest' | 'fallback';
  message?: string;
}> {
  const {
    limitPerQuery = PINS_PER_QUERY_DEFAULT,
    scrollDepth = 7,
    excludeImageUrls = [],
    maxTotal = TAB_PIN_MAX * 2,
    fallbackOffset = 0,
    logKind,
  } = options;

  const uniqueQueries = [...new Set(searchQueries.map((q) => q.trim()).filter(Boolean))];
  if (!uniqueQueries.length) {
    return { pins: [], batches: [], source: 'fallback', message: 'No queries' };
  }

  let context: BrowserContext | null = null;
  const collected: PinterestPin[] = [];
  const batches: SequentialQueryResult[] = [];
  const excludeKeys = [...excludeImageUrls.map(normalizeImageKey)];
  let lastError: string | undefined;

  try {
    context = await createContext();
    const page = await context.newPage();
    page.setDefaultTimeout(SCRAPE_TIMEOUT_MS);

    for (const sq of uniqueQueries) {
      try {
        const batch = await scrapePinsOnPage(page, sq, {
          limit: limitPerQuery,
          scrollDepth,
          excludeImageUrls: excludeKeys,
        });
        batches.push({ query: sq, pins: batch });

        if (logKind) {
          logCollect(logKind, 'query-scrape', {
            query: sq.slice(0, 80),
            count: batch.length,
          });
        }

        for (const p of batch) {
          const key = normalizeImageKey(p.imageUrl);
          if (!excludeKeys.includes(key)) {
            collected.push(p);
            excludeKeys.push(key);
          }
        }
      } catch (e) {
        lastError = e instanceof Error ? e.message : 'query failed';
        batches.push({ query: sq, pins: [] });
        if (logKind) {
          logCollect(logKind, 'query-scrape-error', { query: sq.slice(0, 80), error: lastError });
        }
      }
    }

    const merged = dedupePins(collected).slice(0, maxTotal);
    if (merged.length >= 1) {
      return { pins: merged, batches, source: 'pinterest' };
    }
    throw new Error(lastError || 'Insufficient pins collected');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Pinterest 검색에 실패했습니다';
    const q = uniqueQueries[0] ?? 'promotion';
    return {
      pins: getFallbackPins(q, Math.min(maxTotal, TAB_PIN_MAX), fallbackOffset, excludeKeys),
      batches,
      source: 'fallback',
      message,
    };
  } finally {
    await context?.close().catch(() => undefined);
  }
}
