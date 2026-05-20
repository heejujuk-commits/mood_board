'use client';

import type { PinterestPin } from '@/lib/pinterest/types';

interface MasonryGridProps {
  pins: PinterestPin[];
  onOpen: (pin: PinterestPin) => void;
  onSave: (pin: PinterestPin) => void;
  onUseStyle: (pin: PinterestPin) => void;
}

export function MasonryGrid({ pins, onOpen, onSave, onUseStyle }: MasonryGridProps) {
  if (!pins.length) return null;

  return (
    <div className="masonry">
      {pins.map((pin, i) => (
        <article
          key={`${pin.imageUrl}-${i}`}
          className="ref-item"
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
          <div className="ref-overlay">
            <button
              type="button"
              className="ref-ov-btn primary"
              onClick={(e) => {
                e.stopPropagation();
                onUseStyle(pin);
              }}
            >
              이 스타일로 생성 →
            </button>
            <button
              type="button"
              className="ref-ov-btn"
              onClick={(e) => {
                e.stopPropagation();
                onSave(pin);
              }}
            >
              저장
            </button>
            <button
              type="button"
              className="ref-ov-btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpen(pin);
              }}
            >
              확대
            </button>
          </div>
          <div className="ref-caption">{pin.title}</div>
        </article>
      ))}
    </div>
  );
}
