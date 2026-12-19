'use client';

import { Button, Drawer } from '@heroui/react';
import { Funnel } from '@phosphor-icons/react/dist/ssr';
import { parseAsString, useQueryStates } from 'nuqs';
import { useTransition } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import type { CareerMeta } from '@/lib/career/types';
import { useCities, useDictionary } from '@/lib/content/use-dictionary';

const parsers = {
  city: parseAsString,
  transaction: parseAsString,
  category: parseAsString,
  experienceLevel: parseAsString,
  schedule: parseAsString,
  sort: parseAsString,
  page: parseAsString,
};

/** Filtres d'offres écrits dans l'URL (partageables) ; panneau depuis le bas sur mobile, comme les autres rubriques. */
export function JobFilters({ meta, ctaLabel = 'Voir les offres' }: { meta: CareerMeta; ctaLabel?: string }) {
  // Villes : liste unique modifiable dans l'admin (Libellés et listes > Villes proposées)
  const CITIES = useCities();
  const allCities = useDictionary().t('commun.toutes_villes', 'Toutes les villes');
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<Record<keyof typeof parsers, string | null>>) => startTransition(() => void setQ({ ...patch, page: null }));
  const active = [q.city, q.transaction, q.category, q.experienceLevel, q.schedule].filter(Boolean).length;

  const body = (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <FilterSelect label="Ville" value={q.city} onChange={(v) => set({ city: v })} options={CITIES.map((c) => [c, c])} allLabel={allCities} />
      <FilterSelect label="Métier" value={q.category} onChange={(v) => set({ category: v })} options={Object.entries(meta.professions)} allLabel="Tous les métiers" />
      <FilterSelect label="Contrat" value={q.transaction} onChange={(v) => set({ transaction: v })} options={Object.entries(meta.contractTypes)} allLabel="Tous les contrats" />
      <FilterSelect label="Expérience" value={q.experienceLevel} onChange={(v) => set({ experienceLevel: v })} options={Object.entries(meta.experienceLevels)} allLabel="Tous niveaux" />
      <FilterSelect label="Temps de travail" value={q.schedule} onChange={(v) => set({ schedule: v })} options={Object.entries(meta.schedules)} allLabel="Indifférent" />
      {active > 0 && (
        <button
          type="button"
          onClick={() => set({ city: null, transaction: null, category: null, experienceLevel: null, schedule: null })}
          className="h-11 justify-self-start px-1 text-sm font-semibold text-brand-ink hover:underline sm:col-span-2 lg:col-span-5"
        >
          Effacer les filtres
        </button>
      )}
    </div>
  );

  return (
    <div aria-busy={pending}>
      <div className="hidden rounded-[var(--radius)] border border-line bg-card p-4 shadow-card lg:block">{body}</div>
      <div className="lg:hidden">
        <Drawer>
          <Button variant="outline" className="h-11 w-full bg-card font-semibold">
            <Funnel size={18} aria-hidden /> Filtres{active ? ` (${active})` : ''}
          </Button>
          <Drawer.Backdrop>
            <Drawer.Content placement="bottom">
              <Drawer.Dialog className="max-h-[90dvh]">
                <Drawer.CloseTrigger aria-label="Fermer les filtres" />
                <Drawer.Header>
                  <Drawer.Heading>Filtres</Drawer.Heading>
                </Drawer.Header>
                <Drawer.Body className="overflow-y-auto">{body}</Drawer.Body>
                <Drawer.Footer>
                  <Button slot="close" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">
                    {ctaLabel}
                  </Button>
                </Drawer.Footer>
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
      </div>
    </div>
  );
}

export function JobSort() {
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  return (
    <FilterSelect label="Trier par" className="sm:w-56" value={q.sort} onChange={(v) => void setQ({ sort: v, page: null })} allLabel="Plus récentes" options={[['salary_desc', 'Salaire le plus élevé']]} />
  );
}
