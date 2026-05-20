'use client';

import { BriefAnalyzer } from '@/components/BriefAnalyzer';
import { KeywordSuggestions } from '@/components/KeywordSuggestions';
import type { BriefAnalysisResult } from '@/lib/brief/types';
import { hasFormSearchInput } from '@/lib/moodboard/generate';
import type { StudioFormState } from '@/lib/moodboard/types';
import {
  STUDIO_CATEGORIES,
  STUDIO_MOODS,
  STUDIO_SEASONS,
} from '@/lib/studio/constants';

interface SidebarProps {
  form: StudioFormState;
  onChange: (form: StudioFormState) => void;
  onGenerateMoodboard: () => void;
  onApplyBrief: (result: BriefAnalysisResult) => void;
  generating: boolean;
  briefApplying?: boolean;
}

function ChipGroup({
  items,
  selected,
  onToggle,
}: {
  items: readonly string[];
  selected: string[];
  onToggle: (item: string) => void;
}) {
  return (
    <div className="chip-group">
      {items.map((item) => (
        <button
          key={item}
          type="button"
          className={`chip${selected.includes(item) ? ' active' : ''}`}
          onClick={() => onToggle(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export function Sidebar({
  form,
  onChange,
  onGenerateMoodboard,
  onApplyBrief,
  generating,
  briefApplying,
}: SidebarProps) {
  const canGenerate = hasFormSearchInput(form);

  const toggle = (key: 'season' | 'mood' | 'category', value: string) => {
    const list = form[key];
    const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
    onChange({ ...form, [key]: next });
  };

  return (
    <aside className="sidebar">
      <section className="sidebar-section sidebar-section-brief">
        <BriefAnalyzer onApply={onApplyBrief} disabled={generating || briefApplying} />
      </section>

      <section className="sidebar-section">
        <h2 className="sidebar-label">검색어</h2>
        <p className="sidebar-hint">키워드만 입력해도 무드보드를 생성할 수 있습니다. 기획안 첨부는 선택 사항입니다.</p>
        <div className="field">
          <label htmlFor="f-campaign">
            프로모션명 <span className="field-optional">선택</span>
          </label>
          <input
            id="f-campaign"
            type="text"
            value={form.campaign}
            onChange={(e) => onChange({ ...form, campaign: e.target.value })}
            placeholder="예: 여름 바캉스 마트대전"
          />
        </div>
        <div className="field field-spaced">
          <label htmlFor="f-keywords">
            키워드 <span className="field-optional">필수</span>
          </label>
          <textarea
            id="f-keywords"
            value={form.keywords}
            onChange={(e) => onChange({ ...form, keywords: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && canGenerate && !generating) {
                e.preventDefault();
                onGenerateMoodboard();
              }
            }}
            placeholder="쉼표로 구분&#10;예: 여름, 바캉스, 핑크, 선물"
            rows={3}
          />
        </div>
        <KeywordSuggestions
          form={form}
          onKeywordsChange={(keywords) => onChange({ ...form, keywords })}
        />
      </section>

      <section className="sidebar-section">
        <h2 className="sidebar-label">시즌 / 분위기</h2>
        <div className="field">
          <label>시즌</label>
          <ChipGroup
            items={STUDIO_SEASONS}
            selected={form.season}
            onToggle={(v) => toggle('season', v)}
          />
        </div>
        <div className="field field-spaced">
          <label>분위기</label>
          <ChipGroup items={STUDIO_MOODS} selected={form.mood} onToggle={(v) => toggle('mood', v)} />
        </div>
      </section>

      <section className="sidebar-section">
        <h2 className="sidebar-label">상품 카테고리</h2>
        <div className="field">
          <ChipGroup
            items={STUDIO_CATEGORIES}
            selected={form.category}
            onToggle={(v) => toggle('category', v)}
          />
        </div>
      </section>

      <div className="sidebar-actions">
        <button
          type="button"
          className="run-btn"
          onClick={onGenerateMoodboard}
          disabled={generating || !canGenerate}
        >
          {generating ? '생성 중…' : '무드보드 생성 →'}
        </button>
        <p className="api-hint">
          검색어만으로 무드보드·Pinterest 레퍼런스가 함께 생성됩니다. ⌘/Ctrl+Enter로 빠르게 생성할 수
          있습니다.
        </p>
      </div>
    </aside>
  );
}
