'use client';

import { MapPin } from '@phosphor-icons/react/dist/ssr';
import { useCallback, useState } from 'react';
import { AreaMap } from '@/components/maps';
import { useDictionary } from '@/lib/content/use-dictionary';

/**
 * Situation d'un bien : quartier et ville en texte, toujours ; la zone approximative sur la carte seulement si un fournisseur est réglé et
 * répond (UX-004). Jamais l'adresse : la position est arrondie par l'API.
 */
export function Situation({ city, district, center, carte }: { city: string; district: string | null; center: { lat: number; lng: number } | null; carte: boolean }) {
  const { t: tf } = useDictionary();
  const [echec, setEchec] = useState(false);
  const retirer = useCallback(() => setEchec(true), []);
  const avecCarte = carte && !echec && center !== null;
  return (
    <section className="mt-8" aria-labelledby="situation">
      <h2 id="situation" className="text-xl font-bold text-brand-ink">{tf('site.immo.situation', 'Situation')}</h2>
      <p className="mt-3 flex items-center gap-2 font-semibold text-ink" data-testid="situation-texte">
        <MapPin size={20} className="shrink-0 text-brand" aria-hidden />
        {district ? `${district}, ${city}` : city}
      </p>
      <p className="mt-1 text-sm text-subtle">
        {avecCarte ? tf('site.immo.zone_approximative_environ_600_m_l', 'Zone approximative (environ 600 m) : l’adresse exacte est communiquée après contact.') : tf('site.lieu.adresse_apres_contact', 'L’adresse exacte est communiquée après contact.')}
      </p>
      {avecCarte && (
        <div className="mt-3 h-64 overflow-hidden rounded-[var(--radius)] border border-line sm:h-72" data-testid="area-map">
          <AreaMap center={center} onEchec={retirer} label={tf('site.immo.zone_approximative_du_bien_a_city', 'Zone approximative du bien à {city}', { city })} />
        </div>
      )}
    </section>
  );
}
