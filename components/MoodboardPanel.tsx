'use client';

import { useState } from 'react';
import type { MoodboardData, StudioFormState } from '@/lib/moodboard/types';
import type { ColorStyleType } from '@/lib/moodboard/color-system';
import { ColorSystemControls } from './ColorSystemControls';

type StyleChoice = ColorStyleType | 'auto';

interface MoodboardPanelProps {
  data: MoodboardData | null;
  form?: StudioFormState;
  colorStyleType: StyleChoice;
  colorBoldness: number;
  onColorStyleTypeChange: (type: StyleChoice) => void;
  onColorBoldnessChange: (value: number) => void;
  onColorBoldnessCommit?: () => void;
  onRegenerateColorMood: () => void;
  colorControlsDisabled?: boolean;
  onCopyHex: (hex: string) => void;
  onSelectPrompt: (prompt: string) => void;
  onExploreObject?: (name: string) => void;
}

function buildPaletteMeta(form: StudioFormState | undefined, data: MoodboardData): string {
  const parts = [
    data.color_style_label,
    form?.campaign,
    ...(form?.season ?? []).slice(0, 1),
  ].filter(Boolean);
  return parts.join(' · ') || `팔레트 ${data.palette.length}색`;
}

export function MoodboardPanel({
  data,
  form,
  colorStyleType,
  colorBoldness,
  onColorStyleTypeChange,
  onColorBoldnessChange,
  onColorBoldnessCommit,
  onRegenerateColorMood,
  colorControlsDisabled,
  onCopyHex,
  onSelectPrompt,
  onExploreObject,
}: MoodboardPanelProps) {
  const [promptsOpen, setPromptsOpen] = useState(false);

  if (!data) {
    return (
      <div className="empty-state">
        <div className="empty-icon">◈</div>
        <p>왼쪽에 검색어(키워드)를 입력하고 무드보드 생성을 눌러주세요</p>
        <p className="empty-state-hint">기획안 첨부·링크 없이도 시작할 수 있습니다</p>
      </div>
    );
  }

  const styleTags = [...data.style_keywords, ...data.texture_keywords];
  const hasTags = styleTags.length > 0 || data.objects.length > 0;

  return (
    <div className="moodboard-panel">
      <div className="mb-panel-head">
        <h2 className="mb-panel-title">컬러 시스템</h2>
        <span className="mb-panel-meta">{buildPaletteMeta(form, data)}</span>
      </div>

      <ColorSystemControls
        styleType={colorStyleType}
        boldness={colorBoldness}
        styleLabel={data.color_style_label}
        direction={data.color_direction}
        fromRefs={data.palette_from_refs}
        onStyleTypeChange={onColorStyleTypeChange}
        onBoldnessChange={onColorBoldnessChange}
        onBoldnessCommit={onColorBoldnessCommit}
        onRegenerateMood={onRegenerateColorMood}
        disabled={colorControlsDisabled}
      />

      <div className="mb-palette mb-palette-roles">
        {data.palette.map((c) => (
          <button
            key={`${c.role}-${c.hex}`}
            type="button"
            className="mb-swatch"
            onClick={() => onCopyHex(c.hex)}
            title={`${c.role} ${c.hex} — 클릭하여 복사`}
          >
            <span className="mb-swatch-role">{c.role}</span>
            <span className="mb-swatch-color" style={{ background: c.hex }} />
            <span className="mb-swatch-meta">
              <span className="mb-swatch-hex">{c.hex}</span>
            </span>
          </button>
        ))}
      </div>

      {hasTags && (
        <div className="mb-tag-flow">
          <span className="mb-flow-label">태그</span>
          <div className="mb-pills">
            {styleTags.map((k) => (
              <span key={`s-${k}`} className="mb-pill">
                {k}
              </span>
            ))}
            {data.objects.map((o) =>
              onExploreObject ? (
                <button
                  key={`o-${o.name}`}
                  type="button"
                  className="mb-pill mb-pill-obj mb-pill-clickable"
                  title={`${o.desc} — 아이콘·3D 레퍼런스 탐색`}
                  onClick={() => onExploreObject(o.name)}
                >
                  {o.emoji} {o.name}
                </button>
              ) : (
                <span key={`o-${o.name}`} className="mb-pill mb-pill-obj" title={o.desc}>
                  {o.emoji} {o.name}
                </span>
              )
            )}
          </div>
        </div>
      )}

      {data.mj_prompts.length > 0 && (
        <div className="mb-prompts-zone">
          <button
            type="button"
            className="mb-prompts-toggle"
            onClick={() => setPromptsOpen((v) => !v)}
          >
            {promptsOpen ? '프롬프트 접기' : `프롬프트 ${data.mj_prompts.length}`}
          </button>

          {promptsOpen && (
            <div className="mb-prompts-list">
              {data.mj_prompts.map((p) => (
                <div key={p.label} className="mb-prompt-block">
                  <div className="mb-prompt-block-head">
                    <code className="mb-prompt-tag">{p.label}</code>
                    <button
                      type="button"
                      className="mb-btn-copy"
                      onClick={() => navigator.clipboard.writeText(p.prompt)}
                    >
                      복사
                    </button>
                  </div>
                  <pre className="mb-code">{p.prompt}</pre>
                  <button
                    type="button"
                    className="mb-prompt-use"
                    onClick={() => onSelectPrompt(p.prompt)}
                  >
                    비주얼 생성 →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
