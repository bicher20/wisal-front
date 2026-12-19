'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { useMemo } from 'react';
import { ResultsMap } from '@/components/maps';
import { shortPrice, type MapPoint } from '@/lib/maps/clusters';
import type { ListingCard } from '@/lib/immo/types';

export function MapPanel({ listings }: { listings: ListingCard[] }) {
  const { t: tf } = useDictionary();
  const points = useMemo<MapPoint[]>(
    () =>
      listings
        .filter((l) => l.lat !== null && l.lng !== null)
        .map((l) => ({ id: l.id, lat: l.lat!, lng: l.lng!, label: shortPrice(l.price), title: l.title, href: `/immo/annonce/${l.slug}` })),
    [listings],
  );
  return (
    <div className="relative h-full overflow-hidden rounded-[var(--radius)] border border-line" data-testid="results-map">
      <ResultsMap points={points} />
      <p className="pointer-events-none absolute inset-x-3 bottom-3 z-[5] me-24 rounded-xl bg-card/95 px-3 py-2 text-xs text-subtle shadow-card">{tf('site.immo.positions_approximatives_l_adresse', 'Positions approximatives : l’adresse exacte est communiquée après contact.')}</p>
    </div>
  );
}
