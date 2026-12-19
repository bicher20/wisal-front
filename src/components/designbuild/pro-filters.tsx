'use client';

import { parseAsString, useQueryStates } from 'nuqs';
import { useTransition } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import { useCities, useDictionary } from '@/lib/content/use-dictionary';

const parsers = { city: parseAsString, service: parseAsString, verified: parseAsString, page: parseAsString };

/** Filtres de l'annuaire écrits dans l'URL (partageables), même composant que les autres rubriques. */
export function ProFilters({ services, serviceLabel }: { services: Record<string, string>; serviceLabel: string }) {
  const { t: tf } = useDictionary();
  // Villes : liste unique modifiable dans l'admin (Libellés et listes > Villes proposées)
  const CITIES = useCities();
  const allCities = useDictionary().t('commun.toutes_villes', 'Toutes les villes');
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<Record<keyof typeof parsers, string | null>>) => startTransition(() => void setQ({ ...patch, page: null }));
  const active = [q.city, q.service, q.verified].filter(Boolean).length;
  return (
    <div aria-busy={pending} className="grid gap-3 rounded-[var(--radius)] border border-line bg-card p-4 shadow-card sm:grid-cols-3">
      <FilterSelect label={tf('site.projets.ville', 'Ville')} value={q.city} onChange={(v) => set({ city: v })} options={CITIES.map((c) => [c, c])} allLabel={allCities} />
      <FilterSelect label={serviceLabel} value={q.service} onChange={(v) => set({ service: v })} options={Object.entries(services)} allLabel={tf('site.projets.tout', 'Tout')} />
      <FilterSelect label={tf('site.projets.profil', 'Profil')} value={q.verified} onChange={(v) => set({ verified: v })} options={[['true', tf('site.projets.verifies_uniquement', 'Vérifiés uniquement')]]} allLabel={tf('site.projets.tous_les_profils', 'Tous les profils')} />
      {active > 0 && (
        <button type="button" onClick={() => set({ city: null, service: null, verified: null })} className="h-11 justify-self-start px-1 text-sm font-semibold text-brand-ink hover:underline sm:col-span-3">
          {tf('site.projets.effacer_les_filtres', 'Effacer les filtres')}</button>
      )}
    </div>
  );
}
