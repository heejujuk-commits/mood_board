'use client';

import type { PinterestPin, RefKind } from '@/lib/pinterest/types';
import { groupPinsForDisplay } from '@/lib/pinterest/diversity';
import { RefGrid } from './RefGrid';

interface RefGroupedGridProps {
  pins: PinterestPin[];
  variant: RefKind;
  savedUrls: Set<string>;
  onOpen: (pin: PinterestPin) => void;
  onToggleSave: (pin: PinterestPin) => void;
  onUseStyle: (pin: PinterestPin) => void;
  onFindDesign?: (pin: PinterestPin) => void;
  onFindSimilar?: (pin: PinterestPin) => void;
}

export function RefGroupedGrid({
  pins,
  variant,
  savedUrls,
  onOpen,
  onToggleSave,
  onUseStyle,
  onFindDesign,
  onFindSimilar,
}: RefGroupedGridProps) {
  const groups = groupPinsForDisplay(pins);
  if (groups.length <= 1) {
    return (
      <RefGrid
        pins={pins}
        variant={variant}
        savedUrls={savedUrls}
        onOpen={onOpen}
        onToggleSave={onToggleSave}
        onUseStyle={onUseStyle}
        onFindDesign={onFindDesign}
        onFindSimilar={onFindSimilar}
      />
    );
  }

  return (
    <div className="ref-grouped">
      {groups.map((g) => (
        <section key={g.groupId} className="ref-style-section">
          <header className="ref-style-section-head">
            <h3 className="ref-style-section-title">{g.label}</h3>
            <span className="ref-style-section-count">{g.pins.length}</span>
          </header>
          <RefGrid
            pins={g.pins}
            variant={variant}
            savedUrls={savedUrls}
            onOpen={onOpen}
            onToggleSave={onToggleSave}
            onUseStyle={onUseStyle}
            onFindDesign={onFindDesign}
            onFindSimilar={onFindSimilar}
          />
        </section>
      ))}
    </div>
  );
}
