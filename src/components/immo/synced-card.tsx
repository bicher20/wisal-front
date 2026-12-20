'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useMapSync } from '@/components/maps/map-sync';

/** Annonce de la liste reliée à la carte : survol = pastille mise en avant ; pastille cliquée = annonce mise en avant. */
export function SyncedCard({ id, children }: { id: string; children: ReactNode }) {
  const { selectedId, hoveredId, setHovered } = useMapSync();
  const ref = useRef<HTMLDivElement>(null);
  const selected = selectedId === id;
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [selected]);
  return (
    <div
      ref={ref}
      data-listing-id={id}
      data-map-active={selected || hoveredId === id ? 'true' : undefined}
      onMouseEnter={() => setHovered(id)}
      onMouseLeave={() => setHovered(null)}
      onFocusCapture={() => setHovered(id)}
      onBlurCapture={() => setHovered(null)}
      className={`rounded-[1.5rem] transition-shadow ${selected ? 'ring-2 ring-brand ring-offset-4 ring-offset-card' : ''}`}
    >
      {children}
    </div>
  );
}
