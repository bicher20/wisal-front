'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

type Sync = {
  hoveredId: string | null;
  selectedId: string | null;
  setHovered: (id: string | null) => void;
  setSelected: (id: string | null) => void;
  /** Carte refusée ou injoignable après coup : sa colonne disparaît, la liste prend la place (UX-004). */
  enEchec: boolean;
  signalerEchec: () => void;
};

const Ctx = createContext<Sync | null>(null);

/** Synchronisation carte ↔ liste : survol d'une annonce = pastille mise en avant, clic sur la pastille = annonce mise en avant. */
export function MapSyncProvider({ children }: { children: ReactNode }) {
  const [hoveredId, setHovered] = useState<string | null>(null);
  const [selectedId, setSelected] = useState<string | null>(null);
  const [enEchec, setEnEchec] = useState(false);
  const value = useMemo(() => ({ hoveredId, selectedId, setHovered, setSelected, enEchec, signalerEchec: () => setEnEchec(true) }), [hoveredId, selectedId, enEchec]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMapSync(): Sync {
  const c = useContext(Ctx);
  if (!c) throw new Error('useMapSync hors de MapSyncProvider');
  return c;
}
