'use client';

import dynamic from 'next/dynamic';
import type { ListingCard } from '@/lib/immo/types';

// Leaflet n'existe que dans le navigateur
const ResultsMap = dynamic(() => import('./results-map'), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-page" /> });

export function MapPanel({ listings }: { listings: ListingCard[] }) {
  return (
    <div className="relative h-full overflow-hidden rounded-[var(--radius)] border border-line">
      <ResultsMap listings={listings} />
      <p className="pointer-events-none absolute inset-x-3 bottom-3 z-[500] rounded-xl bg-card/95 px-3 py-2 text-xs text-subtle shadow-card">Positions approximatives : l’adresse exacte est communiquée après contact.</p>
    </div>
  );
}
