'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { hasFormSearchInput, parseKeywords } from '@/lib/moodboard/generate';
import type { StudioFormState } from '@/lib/moodboard/types';
import {
  SUGGESTION_GROUP_KEYS,
  SUGGESTION_GROUP_LABELS,
  type SuggestionGroups,
} from '@/lib/keywords/types';

interface KeywordSuggestionsProps {
  form: StudioFormState;
  onKeywordsChange: (keywords: string) => void;
}

function normalizeKeyword(k: string): string {
  return k.replace(/^#/, '').trim();
}

function isKeywordSelected(keyword: string, selected: string[]): boolean {
  const n = normalizeKeyword(keyword).toLowerCase();
  return selected.some((s) => normalizeKeyword(s).toLowerCase() === n);
}

function toggleKeywordInRaw(keyword: string, raw: string): string {
  const kw = normalizeKeyword(keyword);
  const list = parseKeywords(raw);
  const idx = list.findIndex((s) => normalizeKeyword(s).toLowerCase() === kw.toLowerCase());
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push(kw);
  }
  return list.join(', ');
}

const EMPTY_GROUPS: SuggestionGroups = {
  mood: [],
  design: [],
  photo: [],
  trend: [],
  commerce: [],
};

export function KeywordSuggestions({ form, onKeywordsChange }: KeywordSuggestionsProps) {
  const [groups, setGroups] = useState<SuggestionGroups>(EMPTY_GROUPS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const refreshSeed = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const selected = parseKeywords(form.keywords);

  const fetchSuggestions = useCallback(
    async (refresh = false) => {
      if (!hasFormSearchInput(form)) {
        setGroups(EMPTY_GROUPS);
        setError(null);
        return;
      }

      if (refresh) refreshSeed.current += 1;

      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;

      setLoading(true);
      setError(null);

      try {
        const res = await fetch('/api/keywords/suggest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: ac.signal,
          body: JSON.stringify({
            campaign: form.campaign,
            keywords: form.keywords,
            season: form.season,
            mood: form.mood,
            category: form.category,
            refresh,
            refreshSeed: refreshSeed.current,
          }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? '추천 키워드를 불러오지 못했습니다.');
        }

        const data = (await res.json()) as { groups: SuggestionGroups };
        if (!ac.signal.aborted) {
          setGroups(data.groups ?? EMPTY_GROUPS);
        }
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        if (!ac.signal.aborted) {
          setError(e instanceof Error ? e.message : '추천 키워드를 불러오지 못했습니다.');
        }
      } finally {
        if (!ac.signal.aborted) setLoading(false);
      }
    },
    [form.campaign, form.keywords, form.season, form.mood, form.category]
  );

  useEffect(() => {
    if (!hasFormSearchInput(form)) {
      setGroups(EMPTY_GROUPS);
      return;
    }

    const timer = setTimeout(() => {
      fetchSuggestions(false);
    }, 600);

    return () => clearTimeout(timer);
  }, [fetchSuggestions]);

  const handleToggle = (keyword: string) => {
    onKeywordsChange(toggleKeywordInRaw(keyword, form.keywords));
  };

  const totalCount = SUGGESTION_GROUP_KEYS.reduce((n, k) => n + (groups[k]?.length ?? 0), 0);
  const showGroups = hasFormSearchInput(form) && totalCount > 0;

  return (
    <div className="kw-suggest">
      <div className="kw-suggest-head">
        <span className="kw-suggest-title">추천 키워드</span>
        {hasFormSearchInput(form) && (
          <button
            type="button"
            className="kw-suggest-refresh"
            onClick={() => fetchSuggestions(true)}
            disabled={loading}
            aria-label="추천 새로고침"
          >
            {loading ? '생성 중…' : '추천 새로고침'}
          </button>
        )}
      </div>

      {!hasFormSearchInput(form) && (
        <p className="kw-suggest-hint">
          검색어(키워드)를 입력하면 AI가 스타일 키워드를 추천합니다. 시즌·분위기·카테고리를 함께 선택할 수도
          있습니다.
        </p>
      )}

      {loading && !showGroups && hasFormSearchInput(form) && (
        <p className="kw-suggest-hint">키워드 추천 생성 중…</p>
      )}

      {error && <p className="kw-suggest-error">{error}</p>}

      {showGroups &&
        SUGGESTION_GROUP_KEYS.map((key) => {
          const items = groups[key];
          if (!items?.length) return null;
          return (
            <div key={key} className="kw-suggest-group">
              <span className="kw-suggest-group-label">{SUGGESTION_GROUP_LABELS[key]}</span>
              <div className="kw-suggest-tags">
                {items.map((item) => {
                  const active = isKeywordSelected(item, selected);
                  return (
                    <button
                      key={`${key}-${item}`}
                      type="button"
                      className={`kw-tag${active ? ' active' : ''}`}
                      onClick={() => handleToggle(item)}
                      aria-pressed={active}
                    >
                      #{normalizeKeyword(item)}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
    </div>
  );
}
