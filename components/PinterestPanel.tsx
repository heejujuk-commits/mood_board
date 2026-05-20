'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { buildSearchQueryFromForm } from '@/lib/moodboard/generate';
import type { StudioFormState } from '@/lib/moodboard/types';
import { getCategoryMeta } from '@/lib/pinterest/categories';
import { QUERIES_PER_ROUND, TAB_PIN_MAX } from '@/lib/pinterest/query-pools';
import { buildDesignSearchFromMoodPin } from '@/lib/pinterest/ref-queries';
import { loadSavedPins, persistSavedPins, savedUrlSet, toggleSavedPin } from '@/lib/pinterest/saved';
import type {
  CategoryCache,
  PinStyleAnalysis,
  PinterestPin,
  RefKind,
  SearchVariant,
} from '@/lib/pinterest/types';
import { emptyCategoryCache } from '@/lib/pinterest/types';
import { buildSimilarObjectQuery } from '@/lib/pinterest/object-refs';
import { buildVariantSearchQuery } from '@/lib/pinterest/variants';
import { PinExploreTabs } from './PinExploreTabs';
import { PinLightbox } from './PinLightbox';
import { PinSearchMeta } from './PinSearchMeta';
import { RefGrid } from './RefGrid';
import { RefTabEmptyState } from './RefTabEmptyState';

interface PinterestPanelProps {
  defaultQuery?: string;
  searchNonce?: number;
  objectSearchFocus?: string | null;
  objectSearchNonce?: number;
  hideSearchBar?: boolean;
  form?: StudioFormState;
  onUseStyle: (pin: PinterestPin, stylePrompt: string) => void;
  onNotify: (msg: string) => void;
  onMoodPinsLoaded?: (pins: PinterestPin[]) => void;
}

interface CollectResponse {
  query: string;
  kind: RefKind;
  searchQuery: string;
  pins: PinterestPin[];
  source: 'pinterest' | 'fallback';
  loadMore?: boolean;
  message?: string;
  error?: string;
}

async function fetchCollect(body: Record<string, unknown>): Promise<CollectResponse> {
  const res = await fetch('/api/pinterest/collect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '검색에 실패했습니다');
  return data as CollectResponse;
}

export function PinterestPanel({
  defaultQuery = '',
  searchNonce = 0,
  objectSearchFocus = null,
  objectSearchNonce = 0,
  hideSearchBar = false,
  form,
  onUseStyle,
  onNotify,
  onMoodPinsLoaded,
}: PinterestPanelProps) {
  const [query, setQuery] = useState(defaultQuery);
  const [cache, setCache] = useState<CategoryCache>(emptyCategoryCache);
  const [activeKind, setActiveKind] = useState<RefKind>('mood');
  const [source, setSource] = useState<'pinterest' | 'fallback' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lightboxPin, setLightboxPin] = useState<PinterestPin | null>(null);
  const [savedPins, setSavedPins] = useState<PinterestPin[]>([]);
  const [moodShiftIndex, setMoodShiftIndex] = useState(0);
  const [analysisMap, setAnalysisMap] = useState<Record<string, PinStyleAnalysis>>({});
  const [analyzing, setAnalyzing] = useState(false);
  const [objectFocus, setObjectFocus] = useState<string | null>(null);
  const lastNonce = useRef(0);
  const lastObjectNonce = useRef(0);
  const moodBatchIndex = useRef(0);
  const designBatchIndex = useRef(0);
  const objectBatchIndex = useRef(0);
  const cacheRef = useRef(cache);
  cacheRef.current = cache;

  useEffect(() => {
    setSavedPins(loadSavedPins());
  }, []);

  useEffect(() => {
    if (defaultQuery) setQuery(defaultQuery);
  }, [defaultQuery]);

  const updateCategory = useCallback(
    (kind: RefKind, patch: Partial<CategoryCache[RefKind]>) => {
      setCache((prev) => ({
        ...prev,
        [kind]: { ...prev[kind], ...patch },
      }));
    },
    []
  );

  const collectForKind = useCallback(
    async (
      kind: RefKind,
      q: string,
      options: {
        append?: boolean;
        loadMore?: boolean;
        singleQuery?: string;
        batchOffset?: number;
        focusObject?: string | null;
      } = {}
    ) => {
      const { append = false, loadMore = false, singleQuery, batchOffset = 0 } = options;
      const focus = options.focusObject ?? (kind === 'object' ? objectFocus : null);
      const existing = cacheRef.current[kind].pins;

      const data = await fetchCollect({
        query: q,
        kind,
        form,
        loadMore: append || loadMore,
        batchOffset,
        excludeImageUrls: append || loadMore ? existing.map((p) => p.imageUrl) : [],
        existingPins: append || loadMore ? existing : [],
        searchQuery: singleQuery,
        objectFocus: focus ?? undefined,
      });

      const merged =
        append || loadMore ? [...existing, ...data.pins].slice(0, 40) : data.pins;

      const deduped = merged.filter(
        (pin, i, arr) =>
          arr.findIndex((p) => p.imageUrl.split('?')[0] === pin.imageUrl.split('?')[0]) === i
      );

      updateCategory(kind, {
        pins: deduped,
        queryEn: data.searchQuery,
        fetched: true,
      });

      setSource(data.source);
      setMessage(data.message ?? null);

      if (kind === 'mood' && !append && !loadMore && deduped.length >= 2) {
        onMoodPinsLoaded?.(deduped);
      }

      return { merged: deduped, queryEn: data.searchQuery };
    },
    [form, objectFocus, updateCategory, onMoodPinsLoaded]
  );

  const searchCategory = useCallback(
    async (
      kind: RefKind,
      overrideQuery?: string,
      overrideSearchEn?: string,
      options?: { append?: boolean; loadMore?: boolean }
    ) => {
      const q = (overrideQuery ?? query).trim();
      if (!q) {
        onNotify('검색 키워드를 입력해주세요');
        return;
      }

      const isLoadMore = Boolean(options?.loadMore);
      const isAppend = Boolean(options?.append);

      if (isLoadMore) setLoadingMore(true);
      else setLoading(true);

      setMessage(null);
      try {
        const batchRef =
          kind === 'mood'
            ? moodBatchIndex
            : kind === 'design'
              ? designBatchIndex
              : objectBatchIndex;

        const batchStart = isLoadMore || isAppend ? batchRef.current : 0;
        if (!isLoadMore && !isAppend) batchRef.current = 0;

        const { merged } = await collectForKind(kind, q, {
          append: isAppend || isLoadMore,
          loadMore: isLoadMore,
          singleQuery: overrideSearchEn,
          batchOffset: batchStart,
          focusObject: kind === 'object' ? objectFocus : null,
        });

        batchRef.current = batchStart + QUERIES_PER_ROUND;

        const label = getCategoryMeta(kind).label;
        onNotify(`${label} 레퍼런스 ${merged.length}개를 불러왔습니다`);
      } catch (e) {
        updateCategory(kind, { fetched: true, pins: cacheRef.current[kind].pins });
        onNotify(e instanceof Error ? e.message : '검색에 실패했습니다');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [query, objectFocus, collectForKind, onNotify, updateCategory]
  );

  const prefetchAllTabs = useCallback(
    async (q: string) => {
      setLoading(true);
      moodBatchIndex.current = 0;
      designBatchIndex.current = 0;
      objectBatchIndex.current = 0;
      setActiveKind('mood');

      try {
        await collectForKind('mood', q);
        setLoading(false);
        await Promise.all([
          collectForKind('design', q),
          collectForKind('object', q, { focusObject: objectFocus }),
        ]);
        onNotify('감성·디자인·오브젝트 레퍼런스를 수집했습니다');
      } catch (e) {
        onNotify(e instanceof Error ? e.message : '검색에 실패했습니다');
      } finally {
        setLoading(false);
      }
    },
    [collectForKind, objectFocus, onNotify]
  );

  const handleTabChange = useCallback(
    (kind: RefKind) => {
      setActiveKind(kind);
      const q = query.trim();
      if (!q) return;
      if (!cacheRef.current[kind].fetched) {
        searchCategory(kind);
      }
    },
    [query, searchCategory]
  );

  const search = useCallback(
    async (overrideQuery?: string) => {
      const q = (overrideQuery ?? query).trim();
      if (!q) {
        onNotify('검색 키워드를 입력해주세요');
        return;
      }
      setCache(emptyCategoryCache());
      await prefetchAllTabs(q);
    },
    [query, prefetchAllTabs, onNotify]
  );

  const loadMore = useCallback(async () => {
    const entry = cacheRef.current[activeKind];
    if (!entry.fetched || loading || loadingMore) return;
    if (entry.pins.length >= 40) {
      onNotify('이 탭은 최대 40개까지 불러올 수 있습니다');
      return;
    }
    await searchCategory(activeKind, undefined, undefined, { loadMore: true, append: true });
  }, [activeKind, loading, loadingMore, searchCategory, onNotify]);

  const runVariant = useCallback(
    async (variant: SearchVariant) => {
      if (!form) {
        onNotify('프로모션 정보가 없습니다');
        return;
      }

      let nextMoodIndex = moodShiftIndex;
      if (variant === 'mood-shift') {
        nextMoodIndex = moodShiftIndex + 1;
        setMoodShiftIndex(nextMoodIndex);
      }

      const q = buildSearchQueryFromForm(form);
      const en = buildVariantSearchQuery(form, variant, nextMoodIndex);
      setQuery(q);
      const batchRef =
        activeKind === 'mood'
          ? moodBatchIndex
          : activeKind === 'design'
            ? designBatchIndex
            : objectBatchIndex;
      batchRef.current = 0;
      await searchCategory(activeKind, q, en);
    },
    [form, moodShiftIndex, activeKind, searchCategory, onNotify]
  );

  const findDesignFromMood = useCallback(
    async (pin: PinterestPin) => {
      const q =
        query.trim() ||
        buildSearchQueryFromForm(
          form ?? { campaign: '', keywords: '', season: [], mood: [], category: [] }
        );
      const designEn = buildDesignSearchFromMoodPin(form, pin, q);
      setActiveKind('design');
      designBatchIndex.current = 0;
      await searchCategory('design', q, designEn);
      onNotify('선택한 감성으로 디자인을 검색했습니다');
    },
    [query, form, searchCategory, onNotify]
  );

  const findSimilarObject = useCallback(
    async (pin: PinterestPin) => {
      const q =
        query.trim() ||
        buildSearchQueryFromForm(
          form ?? { campaign: '', keywords: '', season: [], mood: [], category: [] }
        );
      const en = buildSimilarObjectQuery(pin, q);
      setActiveKind('object');
      await searchCategory('object', q, en);
      onNotify('비슷한 오브젝트 레퍼런스를 검색했습니다');
    },
    [query, form, searchCategory, onNotify]
  );

  useEffect(() => {
    if (objectSearchNonce > 0 && objectSearchNonce !== lastObjectNonce.current) {
      lastObjectNonce.current = objectSearchNonce;
      if (objectSearchFocus) {
        setObjectFocus(objectSearchFocus);
        setActiveKind('object');
        objectBatchIndex.current = 0;
        const q =
          query.trim() ||
          buildSearchQueryFromForm(
            form ?? { campaign: '', keywords: '', season: [], mood: [], category: [] }
          );
        if (q) {
          searchCategory('object', q, undefined, { append: false });
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objectSearchNonce, objectSearchFocus]);

  useEffect(() => {
    if (searchNonce > 0 && searchNonce !== lastNonce.current) {
      lastNonce.current = searchNonce;
      setCache(emptyCategoryCache());
      setObjectFocus(null);
      const q = defaultQuery.trim();
      if (q) prefetchAllTabs(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchNonce, defaultQuery]);

  const handleToggleSave = useCallback(
    (pin: PinterestPin) => {
      setSavedPins((prev) => {
        const next = toggleSavedPin(prev, pin);
        persistSavedPins(next);
        const key = pin.imageUrl.split('?')[0];
        const added = next.some((p) => p.imageUrl.split('?')[0] === key);
        onNotify(added ? '이 스타일을 저장했습니다' : '저장을 해제했습니다');
        return next;
      });
    },
    [onNotify]
  );

  const analyzePin = useCallback(
    async (pin: PinterestPin) => {
      const key = pin.imageUrl.split('?')[0];
      setAnalyzing(true);
      try {
        const res = await fetch('/api/style/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageUrl: pin.imageUrl,
            title: pin.title,
            keywords: query,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          onNotify(data.error || '분석 실패');
          return;
        }
        setAnalysisMap((prev) => ({ ...prev, [key]: data }));
        onNotify('컬러와 스타일 태그를 분석했습니다');
      } catch {
        onNotify('스타일 분석에 실패했습니다');
      } finally {
        setAnalyzing(false);
      }
    },
    [query, onNotify]
  );

  const applyStyle = useCallback(
    async (pin: PinterestPin) => {
      onNotify('스타일 분석 중...');
      try {
        const res = await fetch('/api/style/prompt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageUrl: pin.imageUrl,
            title: pin.title,
            keywords: query,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          onNotify(data.error || '프롬프트 생성 실패');
          return;
        }
        onUseStyle(pin, data.prompt);
        setLightboxPin(null);
      } catch {
        onNotify('스타일 반영에 실패했습니다');
      }
    },
    [query, onUseStyle, onNotify]
  );

  const openPin = useCallback(
    (pin: PinterestPin) => {
      setLightboxPin(pin);
      const key = pin.imageUrl.split('?')[0];
      if (!analysisMap[key]) {
        analyzePin(pin);
      }
    },
    [analysisMap, analyzePin]
  );

  const active = cache[activeKind];
  const busy = loading || loadingMore;
  const hasResults = Object.values(cache).some((c) => c.pins.length > 0);
  const hasActiveResults = active.pins.length > 0;
  const savedSet = savedUrlSet(savedPins);
  const counts = Object.fromEntries(
    Object.entries(cache).map(([k, v]) => [k, v.pins.length])
  ) as Partial<Record<RefKind, number>>;
  const hasAnyFetched = Object.values(cache).some((c) => c.fetched);
  const showTabs = hasAnyFetched;
  const showTabEmpty =
    hasAnyFetched && active.fetched && !hasActiveResults && !loading;
  const catMeta = getCategoryMeta(activeKind);
  const lightboxKey = lightboxPin?.imageUrl.split('?')[0] ?? '';
  const findSimilarHandler = activeKind === 'object' ? findSimilarObject : undefined;
  const emphasizeLoadMore = active.pins.length > 0 && active.pins.length < TAB_PIN_MAX;

  const refetchActiveTab = useCallback(() => {
    const q = query.trim();
    if (!q) {
      onNotify('검색 키워드를 입력해주세요');
      return;
    }
    if (activeKind === 'mood') moodBatchIndex.current = 0;
    if (activeKind === 'design') designBatchIndex.current = 0;
    if (activeKind === 'object') objectBatchIndex.current = 0;
    searchCategory(activeKind, q, undefined, { append: false });
  }, [query, activeKind, searchCategory, onNotify]);

  const expandSearchForTab = useCallback(() => {
    if (form) {
      runVariant('recompose');
      return;
    }
    refetchActiveTab();
  }, [form, runVariant, refetchActiveTab]);

  return (
    <>
      <header className="panel-header panel-header-ref">
        <h2 className="panel-title">레퍼런스</h2>
        <p className="panel-meta">
          감성 · 디자인 · 오브젝트 레퍼런스를 Pinterest에서 탐색합니다
        </p>
      </header>

      {active.queryEn && (
        <PinSearchMeta
          key={`${activeKind}|${active.queryEn}`}
          activeKind={activeKind}
          activeCount={active.pins.length}
          queryEn={active.queryEn}
          source={source}
        />
      )}

      {showTabs && (
        <PinExploreTabs
          active={activeKind}
          counts={counts}
          onChange={handleTabChange}
          disabled={busy}
        />
      )}

      {objectFocus && activeKind === 'object' && (
        <p className="pin-object-focus">
          추천 오브젝트: <strong>{objectFocus}</strong>
          <button
            type="button"
            className="pin-object-focus-clear"
            onClick={() => {
              setObjectFocus(null);
              objectBatchIndex.current = 0;
              if (query.trim()) searchCategory('object');
            }}
          >
            초기화
          </button>
        </p>
      )}

      {!hideSearchBar && (
        <div className="pin-search-bar">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !busy && search()}
            placeholder="예: 봄 세일 / 상큼 / 핑크 / 선물"
          />
          <button type="button" onClick={() => search()} disabled={busy}>
            {loading ? '검색 중…' : '검색'}
          </button>
        </div>
      )}

      {message && <p className="pin-alert">{message}</p>}

      {loading && !hasActiveResults && (
        <div className="pin-loading">
          <div className="spinner" />
          Pinterest에서 레퍼런스를 수집하는 중… (최대 {TAB_PIN_MAX}개)
        </div>
      )}

      {!loading && !hasResults && !hasAnyFetched && (
        <div className="empty-state">
          <p>검색어 입력 후 무드보드 생성으로 탐색을 시작하세요</p>
        </div>
      )}

      {showTabEmpty && (
        <RefTabEmptyState
          tabLabel={catMeta.label}
          busy={busy}
          canExpand={Boolean(form)}
          onRefetch={refetchActiveTab}
          onExpand={expandSearchForTab}
          onLoadMore={loadMore}
        />
      )}

      {hasActiveResults && (
        <>
          <RefGrid
            pins={active.pins}
            variant={activeKind}
            savedUrls={savedSet}
            onOpen={openPin}
            onToggleSave={handleToggleSave}
            onUseStyle={applyStyle}
            onFindDesign={activeKind === 'mood' ? findDesignFromMood : undefined}
            onFindSimilar={findSimilarHandler}
          />
          <div className={`pin-actions-footer${emphasizeLoadMore ? ' pin-actions-footer-emphasis' : ''}`}>
            <button
              type="button"
              className={`run-btn run-btn-load-more${emphasizeLoadMore ? ' run-btn-load-more-prominent' : ''}`}
              onClick={loadMore}
              disabled={busy || !active.fetched || active.pins.length >= 40}
            >
              {loadingMore
                ? '불러오는 중…'
                : emphasizeLoadMore
                  ? `더 찾아보기 (${active.pins.length}/${TAB_PIN_MAX}+)`
                  : '더 찾아보기'}
            </button>

            {form && (
              <div className="pin-alt-actions">
                <span className="pin-alt-label">마음에 들지 않나요?</span>
                <div className="pin-alt-btns">
                  <button
                    type="button"
                    className="pin-alt-btn"
                    disabled={busy}
                    onClick={() => runVariant('recompose')}
                  >
                    검색어 다시 조합
                  </button>
                  <button
                    type="button"
                    className="pin-alt-btn"
                    disabled={busy}
                    onClick={() => runVariant('mood-shift')}
                  >
                    분위기 바꿔서 찾기
                  </button>
                  <button
                    type="button"
                    className="pin-alt-btn"
                    disabled={busy || form.category.length === 0}
                    onClick={() => runVariant('category-focus')}
                  >
                    카테고리 기준 재검색
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {savedPins.length > 0 && (
        <section className="ref-section ref-section-saved">
          <div className="ref-section-head ref-section-head-compact">
            <h3 className="ref-section-title">저장한 스타일</h3>
          </div>
          <RefGrid
            pins={savedPins}
            variant="design"
            savedUrls={savedSet}
            onOpen={openPin}
            onToggleSave={handleToggleSave}
            onUseStyle={applyStyle}
          />
        </section>
      )}

      <PinLightbox
        pin={lightboxPin}
        analysis={lightboxKey ? analysisMap[lightboxKey] ?? null : null}
        analyzing={analyzing}
        onClose={() => setLightboxPin(null)}
        onToggleSave={handleToggleSave}
        onUseStyle={applyStyle}
        onAnalyze={analyzePin}
        onFindDesign={findDesignFromMood}
        saved={lightboxPin ? savedSet.has(lightboxKey) : false}
      />
    </>
  );
}
