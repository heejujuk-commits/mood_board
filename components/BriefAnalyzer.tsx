'use client';

import { useCallback, useRef, useState } from 'react';
import type { BriefAnalysisResult, BriefAnalyzeResponse, BriefFileKind } from '@/lib/brief/types';
import { emptyBriefResult } from '@/lib/brief/types';
import { listToText, textToList, briefLoadingLabel, hasBriefContent } from '@/lib/brief/format';
import { BRIEF_ACCEPT } from '@/lib/brief/detect-kind';

interface BriefAnalyzerProps {
  onApply: (result: BriefAnalysisResult) => void;
  disabled?: boolean;
}

type SummaryField = {
  key: keyof BriefAnalysisResult;
  label: string;
  multiline?: boolean;
  list?: boolean;
};

const SUMMARY_FIELDS: SummaryField[] = [
  { key: 'eventName', label: '행사명' },
  { key: 'promotionName', label: '프로모션명' },
  { key: 'period', label: '기간' },
  { key: 'categories', label: '카테고리', list: true },
  { key: 'mainProducts', label: '주요 상품', list: true },
  { key: 'coreBenefits', label: '핵심 혜택', list: true },
  { key: 'discountInfo', label: '할인/쿠폰', list: true },
  { key: 'mainCopyCandidates', label: '메인 카피', list: true },
  { key: 'subCopyCandidates', label: '서브 카피', list: true },
  { key: 'seasonMood', label: '시즌·분위기', list: true },
  { key: 'recommendedKeywords', label: '추천 키워드', list: true },
  { key: 'referenceSearchQueries', label: '레퍼런스 검색어', list: true },
];

export function BriefAnalyzer({ onApply, disabled }: BriefAnalyzerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingKind, setLoadingKind] = useState<BriefFileKind>('unknown');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BriefAnalysisResult | null>(null);
  const [meta, setMeta] = useState<{ source?: string; sheetSummary?: string }>({});
  const [dragOver, setDragOver] = useState(false);

  const analyze = useCallback(async (file?: File, link?: string) => {
    setError(null);
    setLoading(true);
    setLoadingKind(
      file
        ? (file.name.toLowerCase().endsWith('.csv') ||
          file.name.toLowerCase().endsWith('.xlsx') ||
          file.name.toLowerCase().endsWith('.xls')
            ? 'xlsx'
            : 'pdf')
        : 'url'
    );

    try {
      const form = new FormData();
      if (file) form.append('file', file);
      else if (link) form.append('url', link);
      else throw new Error('파일 또는 URL을 입력해 주세요.');

      const res = await fetch('/api/brief/analyze', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? '분석에 실패했습니다.');

      const payload = data as BriefAnalyzeResponse;
      setResult(payload.result);
      setMeta({ source: payload.source, sheetSummary: payload.sheetSummary });
      if (payload.fileKind) setLoadingKind(payload.fileKind);
    } catch (e) {
      setError(e instanceof Error ? e.message : '분석에 실패했습니다.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const onFile = (file: File | null) => {
    if (!file || disabled || loading) return;
    analyze(file);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    onFile(e.dataTransfer.files[0] ?? null);
  };

  const updateField = (key: keyof BriefAnalysisResult, value: string) => {
    setResult((prev) => {
      const base = prev ?? emptyBriefResult();
      const field = SUMMARY_FIELDS.find((f) => f.key === key);
      if (field?.list) {
        return { ...base, [key]: textToList(value) };
      }
      return { ...base, [key]: value };
    });
  };

  const handleApply = () => {
    if (!result || !hasBriefContent(result)) return;
    onApply(result);
  };

  return (
    <div className="brief-analyzer">
      <h2 className="sidebar-label">
        기획안 분석 <span className="field-optional">선택</span>
      </h2>

      <div
        className={`brief-drop${dragOver ? ' drag-over' : ''}${loading ? ' loading' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => !loading && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={BRIEF_ACCEPT}
          className="brief-file-input"
          disabled={disabled || loading}
          onChange={(e) => onFile(e.target.files?.[0] ?? null)}
        />
        <p className="brief-drop-title">
          {loading ? briefLoadingLabel(loadingKind) : '파일을 드래그하거나 클릭하여 업로드'}
        </p>
        <p className="brief-drop-hint">PDF, PPTX, DOCX, Excel, CSV 지원</p>
      </div>

      <div className="brief-url-row">
        <input
          type="url"
          className="brief-url-input"
          placeholder="웹 링크(URL) 붙여넣기"
          value={url}
          disabled={disabled || loading}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button
          type="button"
          className="brief-url-btn"
          disabled={disabled || loading || !url.trim()}
          onClick={() => analyze(undefined, url.trim())}
        >
          분석
        </button>
      </div>

      {error && <p className="brief-error">{error}</p>}

      {result && hasBriefContent(result) && (
        <div className="brief-summary">
          <div className="brief-summary-head">
            <span className="brief-summary-title">기획안 분석 결과</span>
            {meta.source && (
              <span className="brief-summary-badge">{meta.source === 'openai' ? 'AI' : '로컬'}</span>
            )}
          </div>
          {meta.sheetSummary && <p className="brief-summary-meta">{meta.sheetSummary}</p>}

          <div className="brief-summary-fields">
            {SUMMARY_FIELDS.map(({ key, label, list }) => {
              const val = result[key];
              const display = list && Array.isArray(val) ? listToText(val) : String(val ?? '');
              if (!display && !list) return null;
              return (
                <label key={key} className="brief-field">
                  <span className="brief-field-label">{label}</span>
                  {list ? (
                    <textarea
                      className="brief-field-input"
                      rows={2}
                      value={display}
                      onChange={(e) => updateField(key, e.target.value)}
                    />
                  ) : (
                    <input
                      type="text"
                      className="brief-field-input"
                      value={display}
                      onChange={(e) => updateField(key, e.target.value)}
                    />
                  )}
                </label>
              );
            })}
          </div>

          <button
            type="button"
            className="brief-apply-btn"
            disabled={disabled || loading}
            onClick={handleApply}
          >
            분석 결과 적용
          </button>
        </div>
      )}
    </div>
  );
}
