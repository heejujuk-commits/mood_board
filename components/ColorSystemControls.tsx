'use client';

import {
  COLOR_STYLE_TYPES,
  type ColorStyleType,
} from '@/lib/moodboard/color-system';

type StyleChoice = ColorStyleType | 'auto';

interface ColorSystemControlsProps {
  styleType: StyleChoice;
  boldness: number;
  styleLabel?: string;
  direction?: string;
  fromRefs?: boolean;
  onStyleTypeChange: (type: StyleChoice) => void;
  onBoldnessChange: (value: number) => void;
  onBoldnessCommit?: () => void;
  onRegenerateMood: () => void;
  disabled?: boolean;
}

export function ColorSystemControls({
  styleType,
  boldness,
  styleLabel,
  direction,
  fromRefs,
  onStyleTypeChange,
  onBoldnessChange,
  onBoldnessCommit,
  onRegenerateMood,
  disabled,
}: ColorSystemControlsProps) {
  return (
    <div className="mb-color-system">
      <div className="mb-color-system-head">
        <span className="mb-color-system-title">아트디렉션 컬러</span>
        {styleLabel && (
          <span className="mb-color-style-badge">
            {styleLabel}
            {fromRefs && ' · 레퍼런스 반영'}
          </span>
        )}
      </div>

      {direction && <p className="mb-color-direction">{direction}</p>}

      <div className="mb-color-style-row">
        <span className="mb-color-row-label">스타일</span>
        <div className="mb-color-style-chips">
          <button
            type="button"
            className={`mb-color-chip${styleType === 'auto' ? ' active' : ''}`}
            disabled={disabled}
            onClick={() => onStyleTypeChange('auto')}
          >
            자동
          </button>
          {COLOR_STYLE_TYPES.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`mb-color-chip${styleType === s.id ? ' active' : ''}`}
              disabled={disabled}
              onClick={() => onStyleTypeChange(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-color-bold-row">
        <div className="mb-color-bold-labels">
          <span>안전함</span>
          <span>과감함</span>
        </div>
        <input
          type="range"
          className="mb-color-bold-slider"
          min={0}
          max={100}
          value={boldness}
          disabled={disabled}
          onChange={(e) => onBoldnessChange(Number(e.target.value))}
          onMouseUp={onBoldnessCommit}
          onTouchEnd={onBoldnessCommit}
          aria-label="컬러 다양도"
        />
      </div>

      <button
        type="button"
        className="mb-color-regen-btn"
        disabled={disabled}
        onClick={onRegenerateMood}
      >
        다른 컬러 무드 보기
      </button>
    </div>
  );
}
