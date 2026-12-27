'use client';

import type { ReactNode } from 'react';
import { useMapSync } from '@/components/maps/map-sync';
import { useDictionary } from '@/lib/content/use-dictionary';
import type { ListingCard } from '@/lib/immo/types';
import { MapPanel } from './map-panel';

/**
 * Résultats et carte côte à côte. Sans fournisseur de carte (`carte` faux, connu du serveur), sans position à montrer, ou si la carte
 * échoue après coup : pas de colonne vide, la liste prend toute la largeur (UX-004). Quartier et ville restent écrits sur chaque carte.
 */
export function Resultats({ carte, listings, children }: { carte: boolean; listings: ListingCard[]; children: ReactNode }) {
  const { t: tf } = useDictionary();
  const { enEchec } = useMapSync();
  const visible = carte && !enEchec && listings.some((l) => l.lat !== null && l.lng !== null);
  return (
    <div className={visible ? 'grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]' : ''}>
      <section data-liste-cartes="" aria-label={tf('site.immo.resultats', 'Résultats')} data-carte={visible ? 'oui' : 'non'} className={`grid min-w-0 content-start gap-x-5 gap-y-6 sm:grid-cols-2 sm:gap-y-8 ${visible ? '' : 'lg:grid-cols-3'}`}>
        {children}
      </section>
      {visible && (
        <aside aria-label={tf('site.immo.carte', 'Carte')} className="h-[360px] lg:sticky lg:top-24 lg:h-[calc(100dvh-8rem)]">
          <MapPanel listings={listings} />
        </aside>
      )}
    </div>
  );
}
