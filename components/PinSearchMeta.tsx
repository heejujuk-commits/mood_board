'use client';

import { getCategoryMeta } from '@/lib/pinterest/categories';
import type { RefKind } from '@/lib/pinterest/types';

interface PinSearchMetaProps {
  activeKind: RefKind;
  activeCount: number;
  queryEn: string;
  source: 'pinterest' | 'fallback' | null;
}

function toHashtags(queryEn: string): string[] {
  return queryEn
    .split(/[·|,]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length < 28)
    .slice(0, 10);
}

export function PinSearchMeta({ activeKind, activeCount, queryEn, source }: PinSearchMetaProps) {
  const meta = getCategoryMeta(activeKind);
  const tags = toHashtags(queryEn);

  if (!queryEn) return null;

  return (
    <header className="panel-header panel-header-pin panel-header-pin-compact">
      <div className="panel-header-pin-top">
        <span className="pin-meta-stats">
          {meta.label} <strong>{activeCount}</strong>
          {source && (
            <span className="pin-meta-source">
              · {source === 'pinterest' ? 'Pinterest' : '대체'}
            </span>
          )}
        </span>
      </div>
      {tags.length > 0 && (
        <div className="pin-query-tags" aria-label="검색 스타일 태그">
          {tags.map((tag) => (
            <span key={tag} className="pin-query-tag">
              #{tag.replace(/\s+/g, '').toLowerCase()}
            </span>
          ))}
        </div>
      )}
    </header>
  );
}
