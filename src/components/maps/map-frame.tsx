'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import type { ReactNode, Ref } from 'react';
import type { MapStatus } from './use-map-adapter';

/** Cadre commun : zone de carte, état de chargement et message si aucune carte n'est disponible. */
export function MapFrame({ mapRef, status, label, children }: { mapRef: Ref<HTMLDivElement>; status: MapStatus; label: string; children?: ReactNode }) {
  const { t: tf } = useDictionary();
  return (
    <div className="relative h-full w-full">
      <div ref={mapRef} className="h-full w-full" data-map-status={status} aria-label={label} role="region" />
      {status === 'loading' && <div className="pointer-events-none absolute inset-0 animate-pulse bg-page" aria-hidden />}
      {status === 'unavailable' && (
        <div className="absolute inset-0 flex items-center justify-center bg-page p-6 text-center text-sm text-subtle" role="status">
          {tf('site.commun.carte_momentanement_indisponible', 'Carte momentanément indisponible.')}</div>
      )}
      {children}
    </div>
  );
}
