'use client';

interface RefTabEmptyStateProps {
  tabLabel: string;
  busy: boolean;
  canExpand: boolean;
  onRefetch: () => void;
  onExpand: () => void;
  onLoadMore: () => void;
}

export function RefTabEmptyState({
  tabLabel,
  busy,
  canExpand,
  onRefetch,
  onExpand,
  onLoadMore,
}: RefTabEmptyStateProps) {
  return (
    <div className="empty-state empty-state-compact empty-state-tab">
      <p className="empty-state-title">아직 결과가 없어요. 다른 검색어로 다시 찾아볼까요?</p>
      <p className="empty-state-hint">
        {tabLabel} 탭 기준으로 레퍼런스를 더 찾아볼 수 있습니다
      </p>
      <div className="empty-state-actions">
        <button type="button" className="pin-alt-btn" disabled={busy} onClick={onRefetch}>
          이 탭 기준으로 다시 검색
        </button>
        <button
          type="button"
          className="pin-alt-btn"
          disabled={busy || !canExpand}
          onClick={onExpand}
        >
          검색어 확장해서 찾기
        </button>
        <button type="button" className="pin-alt-btn" disabled={busy} onClick={onLoadMore}>
          더 찾아보기
        </button>
      </div>
    </div>
  );
}
