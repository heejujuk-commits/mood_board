'use client';

import type { PinterestPin, RefKind } from '@/lib/pinterest/types';

interface RefGridProps {
  pins: PinterestPin[];
  variant: RefKind;
  savedUrls: Set<string>;
  onOpen: (pin: PinterestPin) => void;
  onToggleSave: (pin: PinterestPin) => void;
  onUseStyle: (pin: PinterestPin) => void;
  onFindDesign?: (pin: PinterestPin) => void;
  onFindSimilar?: (pin: PinterestPin) => void;
}

export function RefGrid({
  pins,
  variant,
  savedUrls,
  onOpen,
  onToggleSave,
  onUseStyle,
  onFindDesign,
  onFindSimilar,
}: RefGridProps) {
  if (!pins.length) return null;

  const isObject = variant === 'object';
  const saveLabel = isObject ? '저장' : '이 스타일 저장';
  const useLabel = isObject ? '이 오브젝트로 생성' : '이 스타일로 생성';

  return (
    <div className={`ref-grid${isObject ? ' ref-grid-icon3d' : ''}`}>
      {pins.map((pin, i) => {
        const saved = savedUrls.has(pin.imageUrl.split('?')[0]);
        return (
          <article
            key={`${pin.imageUrl}-${i}`}
            className={`ref-item${saved ? ' ref-item-saved' : ''}${isObject ? ' ref-item-icon3d' : ''}`}
            onClick={() => onOpen(pin)}
            onKeyDown={(e) => e.key === 'Enter' && onOpen(pin)}
            role="button"
            tabIndex={0}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="ref-img"
              src={pin.imageUrl}
              alt={pin.title}
              loading="lazy"
              width={pin.width}
              height={pin.height}
            />
            {pin.styleLabel && (
              <span className="ref-pin-tag">{pin.styleLabel}</span>
            )}
            <div className="ref-overlay ref-overlay-minimal">
              <button
                type="button"
                className={`ref-ov-btn${saved ? ' saved' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave(pin);
                }}
              >
                {saved ? '저장됨' : saveLabel}
              </button>
              <button
                type="button"
                className="ref-ov-btn primary"
                onClick={(e) => {
                  e.stopPropagation();
                  onUseStyle(pin);
                }}
              >
                {useLabel}
              </button>
              {variant === 'mood' && onFindDesign && (
                <button
                  type="button"
                  className="ref-ov-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onFindDesign(pin);
                  }}
                >
                  디자인 찾기
                </button>
              )}
              {isObject && onFindSimilar && (
                <button
                  type="button"
                  className="ref-ov-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onFindSimilar(pin);
                  }}
                >
                  비슷한 오브젝트 더 보기
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
