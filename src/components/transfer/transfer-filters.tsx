'use client';

import { Button, Drawer } from '@heroui/react';
import { Funnel } from '@phosphor-icons/react/dist/ssr';
import { parseAsString, useQueryStates } from 'nuqs';
import { useTransition } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import type { TransferMeta } from '@/lib/transfer/types';
import { useCities, useDictionary } from '@/lib/content/use-dictionary';
import { fromPairs, isAmount, toPairs } from '@/lib/content/cities';

const parsers = { city: parseAsString, transaction: parseAsString, category: parseAsString, revenueRange: parseAsString, minChairs: parseAsString, maxPrice: parseAsString, sort: parseAsString, page: parseAsString };

/** Valeurs par défaut ; liste modifiable dans l'admin (Libellés et listes > Listes d’options). */
const CHAIRS_DEFAULT: [string, string][] = [['1', '1 fauteuil et plus'], ['2', '2 fauteuils et plus'], ['3', '3 fauteuils et plus'], ['4', '4 fauteuils et plus']];
/** Valeurs par défaut ; liste modifiable dans l'admin (Libellés et listes > Listes d’options). */
const MAX_PRICES_DEFAULT: [string, string][] = [['500000', 'Jusqu’à 500 000 MAD'], ['1000000', 'Jusqu’à 1 M MAD'], ['2000000', 'Jusqu’à 2 M MAD'], ['4000000', 'Jusqu’à 4 M MAD']];

/** Filtres Transfer écrits dans l'URL ; panneau depuis le bas sur mobile, comme Immo. */
export function TransferFilters({ meta }: { meta: TransferMeta }) {
  const dictionary = useDictionary();
  const MAX_PRICES = toPairs(dictionary.free('budget.cession', fromPairs(MAX_PRICES_DEFAULT), isAmount));
  const CHAIRS = toPairs(dictionary.free('option.fauteuils', fromPairs(CHAIRS_DEFAULT), isAmount));
  // Villes : liste unique modifiable dans l'admin (Libellés et listes > Villes proposées)
  const CITIES = useCities();
  const allCities = useDictionary().t('commun.toutes_villes', 'Toutes les villes');
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<Record<keyof typeof parsers, string | null>>) => startTransition(() => void setQ({ ...patch, page: null }));
  const active = [q.city, q.transaction, q.category, q.revenueRange, q.minChairs, q.maxPrice].filter(Boolean).length;
  const txOptions = Object.entries(meta.transactions).filter(([k]) => k !== 'wanted');

  const body = (
    <div className="grid gap-3 sm:grid-cols-3">
      <FilterSelect label="Ville" value={q.city} onChange={(v) => set({ city: v })} options={CITIES.map((c) => [c, c])} allLabel={allCities} />
      <FilterSelect label="Type d’opération" value={q.transaction} onChange={(v) => set({ transaction: v })} options={txOptions} allLabel="Toutes les opérations" />
      <FilterSelect label="Activité" value={q.category} onChange={(v) => set({ category: v })} options={Object.entries(meta.practiceTypes)} allLabel="Toutes les activités" />
      <FilterSelect label="Chiffre d’affaires" value={q.revenueRange} onChange={(v) => set({ revenueRange: v })} options={Object.entries(meta.revenueRanges)} allLabel="Tous les CA" />
      <FilterSelect label="Fauteuils" value={q.minChairs} onChange={(v) => set({ minChairs: v })} options={CHAIRS} allLabel="Indifférent" />
      <FilterSelect label="Prix affiché" value={q.maxPrice} onChange={(v) => set({ maxPrice: v })} options={MAX_PRICES} allLabel="Tous les prix" />
      {active > 0 && (
        <button type="button" onClick={() => set({ city: null, transaction: null, category: null, revenueRange: null, minChairs: null, maxPrice: null })} className="h-11 justify-self-start px-1 text-sm font-semibold text-brand-ink hover:underline sm:col-span-3">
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
                    Voir les cabinets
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

export function TransferSort() {
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  return (
    <FilterSelect
      label="Trier par"
      className="sm:w-56"
      value={q.sort}
      onChange={(v) => void setQ({ sort: v, page: null })}
      allLabel="Plus récentes"
      options={[
        ['price_asc', 'Prix croissant'],
        ['price_desc', 'Prix décroissant'],
      ]}
    />
  );
}
