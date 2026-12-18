'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { MapView } from '@/lib/maps/types';

type Sync = {
  hoveredId: string | null;
  selectedId: string | null;
  /** Dernière vue de la carte (emprise + zoom) : alimentera la recherche par zone (PostGIS). */
  viewport: MapView | null;
  setHovered: (id: string | null) => void;
  setSelected: (id: string | null) => void;
  setViewport: (v: MapView) => void;
};

const Ctx = createContext<Sync | null>(null);

/** Synchronisation carte ↔ liste : survol d'une annonce = pastille mise en avant, clic sur la pastille = annonce mise en avant. */
export function MapSyncProvider({ children }: { children: ReactNode }) {
  const [hoveredId, setHovered] = useState<string | null>(null);
  const [selectedId, setSelected] = useState<string | null>(null);
  const [viewport, setViewport] = useState<MapView | null>(null);
  const value = useMemo(() => ({ hoveredId, selectedId, viewport, setHovered, setSelected, setViewport }), [hoveredId, selectedId, viewport]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMapSync(): Sync {
  const c = useContext(Ctx);
  if (!c) throw new Error('useMapSync hors de MapSyncProvider');
  return c;
}
