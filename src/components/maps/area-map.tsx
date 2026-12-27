'use client';

import { useEffect, useRef } from 'react';
import type { LatLng } from '@/lib/geo/types';
import { MapFrame } from './map-frame';
import { useMapAdapter } from './use-map-adapter';

/** Zone approximative d'une annonce : un cercle, jamais de repère précis. */
export default function AreaMap({ center, radiusM = 600, label, onEchec }: { center: LatLng; radiusM?: number; label: string; /** Carte injoignable : la fiche retire son cadre. */ onEchec?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const { adapter, status } = useMapAdapter(ref, { center, zoom: 14, label });
  useEffect(() => {
    if (!adapter) return;
    adapter.setCircle(center, radiusM);
    return () => adapter.setCircle(null, 0);
  }, [adapter, center, radiusM]);
  useEffect(() => {
    if (status === 'unavailable') onEchec?.();
  }, [status, onEchec]);
  return <MapFrame mapRef={ref} status={status} label={label} />;
}
