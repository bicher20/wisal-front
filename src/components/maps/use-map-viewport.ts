'use client';

import { useEffect, useState } from 'react';
import type { Bounds } from '@/lib/maps/types';
import { useMapSync } from './map-sync';

/** Emprise sérialisée pour l'API (« ouest,sud,est,nord », 5 décimales ≈ 1 m). */
export function bboxParam(b: Bounds): string {
  return [b.west, b.south, b.east, b.north].map((n) => n.toFixed(5)).join(',');
}

/**
 * Emprise visible de la carte /immo, stabilisée (attente de 400 ms après le dernier mouvement).
 * Prévu pour la recherche par zone côté API (requête PostGIS sur l'emprise) : `bbox` + `zoom`.
 */
export function useMapViewport(delayMs = 400): { bbox: string; zoom: number } | null {
  const { viewport } = useMapSync();
  const [stable, setStable] = useState<{ bbox: string; zoom: number } | null>(null);
  useEffect(() => {
    if (!viewport) return;
    const t = setTimeout(() => setStable({ bbox: bboxParam(viewport.bounds), zoom: Math.round(viewport.zoom) }), delayMs);
    return () => clearTimeout(t);
  }, [viewport, delayMs]);
  return stable;
}
