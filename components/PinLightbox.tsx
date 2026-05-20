'use client';

import type { PinStyleAnalysis, PinterestPin } from '@/lib/pinterest/types';

interface PinLightboxProps {
  pin: PinterestPin | null;
  analysis: PinStyleAnalysis | null;
  analyzing: boolean;
  onClose: () => void;
  onToggleSave: (pin: PinterestPin) => void;
  onUseStyle: (pin: PinterestPin) => void;
  onAnalyze: (pin: PinterestPin) => void;
  onFindDesign?: (pin: PinterestPin) => void;
  saved?: boolean;
}

export function PinLightbox({
  pin,
  analysis,
  analyzing,
  onClose,
  onToggleSave,
  onUseStyle,
  onAnalyze,
  onFindDesign,
  saved,
}: PinLightboxProps) {
  if (!pin) return null;

  return (
    <div
      className="lightbox open"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal
    >
      <div className="lb-inner">
        <button type="button" className="lb-close" onClick={onClose}>
          닫기 ×
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="lb-img" src={pin.imageUrl} alt={pin.title} />

        {analysis && (
          <div className="lb-analysis">
            <div className="lb-colors">
              {analysis.colors.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className="lb-swatch"
                  style={{ background: hex }}
                  title={hex}
                  onClick={() => navigator.clipboard.writeText(hex)}
                />
              ))}
            </div>
            <div className="lb-tags">
              {analysis.tags.map((tag) => (
                <span key={tag} className="lb-tag">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="lb-actions">
          <button type="button" className="lb-action-btn" onClick={() => onToggleSave(pin)}>
            {saved ? '저장 해제' : '이 스타일 저장'}
          </button>
          <button type="button" className="lb-action-btn" onClick={() => onUseStyle(pin)}>
            이 스타일로 생성
          </button>
          <button
            type="button"
            className="lb-action-btn"
            onClick={() => onAnalyze(pin)}
            disabled={analyzing}
          >
            {analyzing ? '분석 중…' : analysis ? '다시 분석' : '컬러·태그 분석'}
          </button>
          {pin.kind === 'mood' && onFindDesign && (
            <button type="button" className="lb-action-btn" onClick={() => onFindDesign(pin)}>
              디자인 레퍼런스 찾기
            </button>
          )}
          <a
            href={pin.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="lb-action-btn"
            style={{ textDecoration: 'none' }}
          >
            Pinterest 원본
          </a>
        </div>
      </div>
    </div>
  );
}
