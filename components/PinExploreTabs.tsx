'use client';

import { REF_CATEGORIES } from '@/lib/pinterest/categories';
import type { RefKind } from '@/lib/pinterest/types';

interface PinExploreTabsProps {
  active: RefKind;
  counts: Partial<Record<RefKind, number>>;
  onChange: (kind: RefKind) => void;
  disabled?: boolean;
}

export function PinExploreTabs({ active, counts, onChange, disabled }: PinExploreTabsProps) {
  return (
    <div className="ref-explore-tabs" role="tablist" aria-label="레퍼런스 탐색">
      {REF_CATEGORIES.map((cat) => {
        const count = counts[cat.id] ?? 0;
        const isActive = active === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`ref-explore-tab${isActive ? ' active' : ''}`}
            disabled={disabled}
            onClick={() => onChange(cat.id)}
            title={cat.desc}
          >
            <span className="ref-explore-tab-label">{cat.label}</span>
            <span
              className={`ref-filter-count${count === 0 ? ' ref-filter-count-zero' : ''}`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
