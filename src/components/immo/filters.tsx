'use client';

import { Funnel } from '@phosphor-icons/react/dist/ssr';
import { parseAsString, useQueryStates } from 'nuqs';
import { Button, Drawer } from '@heroui/react';
import { useTransition } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import type { ImmoMeta } from '@/lib/immo/types';

const parsers = {
  city: parseAsString,
  transaction: parseAsString,
  category: parseAsString,
  maxPrice: parseAsString,
  minSurface: parseAsString,
  elevator: parseAsString,
  parking: parseAsString,
  sort: parseAsString,
  page: parseAsString,
};

const SHORT_TX: Record<string, string> = { lease_transfer: 'Cession de bail', part_time: 'Temps partiel' };

const CITIES = ['Casablanca', 'Rabat', 'Marrakech', 'Tanger', 'Fès', 'Agadir', 'Meknès', 'Oujda', 'Kénitra', 'Tétouan'];

/**
 * Filtres de recherche Immo : chaque choix est écrit dans l'URL (partageable, retour arrière),
 * la page serveur relit l'URL et renvoie les résultats. Sur mobile, les filtres s'ouvrent dans un panneau.
 */
export function ImmoFilters({ meta }: { meta: ImmoMeta }) {
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<Record<keyof typeof parsers, string | null>>) => startTransition(() => void setQ({ ...patch, page: null }));
  const active = [q.city, q.transaction, q.category, q.maxPrice, q.minSurface, q.elevator, q.parking].filter(Boolean).length;

  const select = (label: string, key: keyof typeof parsers, options: [string, string][], placeholder: string) => (
    <FilterSelect label={label} value={q[key]} onChange={(v) => set({ [key]: v })} options={options} allLabel={placeholder} />
  );

  const body = (
    <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
      <div role="radiogroup" aria-label="Type de transaction" className="grid grid-cols-2 gap-1 rounded-2xl bg-page p-1 sm:col-span-2 lg:col-span-1 lg:flex lg:flex-wrap lg:rounded-full">
        {[['', 'Tout'], ...Object.entries(meta.transactions)].map(([v, l]) => {
          const on = (q.transaction ?? '') === v;
          return (
            <button key={v} type="button" role="radio" aria-checked={on} onClick={() => set({ transaction: v || null })} className={`h-10 rounded-xl px-3 text-sm font-medium transition-colors lg:h-9 lg:rounded-full ${on ? 'bg-card text-ink shadow-card' : 'text-subtle hover:text-ink'}`}>
              {SHORT_TX[v] ?? l}
            </button>
          );
        })}
      </div>
      <div className="lg:w-44">{select('Ville', 'city', CITIES.map((c) => [c, c]), 'Toutes les villes')}</div>
      <div className="lg:w-52">{select('Type de bien', 'category', Object.entries(meta.categories), 'Tous les biens')}</div>
      <div className="lg:w-44">{select('Budget max', 'maxPrice', [['10000', '10 000 MAD'], ['20000', '20 000 MAD'], ['30000', '30 000 MAD'], ['1000000', '1 000 000 MAD'], ['3000000', '3 000 000 MAD']], 'Sans limite')}</div>
      <div className="lg:w-40">{select('Surface min', 'minSurface', [['50', '50 m²'], ['80', '80 m²'], ['120', '120 m²'], ['200', '200 m²']], 'Toutes')}</div>
      <div className="flex gap-2">
        {(['elevator', 'parking'] as const).map((k) => {
          const on = q[k] === 'true';
          return (
            <button key={k} type="button" aria-pressed={on} onClick={() => set({ [k]: on ? null : 'true' })} className={`h-11 rounded-full border px-4 text-sm font-medium transition-colors ${on ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-card text-subtle hover:text-ink'}`}>
              {k === 'elevator' ? 'Ascenseur' : 'Parking'}
            </button>
          );
        })}
      </div>
      {active > 0 && (
        <button type="button" onClick={() => set({ city: null, transaction: null, category: null, maxPrice: null, minSurface: null, elevator: null, parking: null })} className="h-11 px-2 text-sm font-semibold text-brand-ink hover:underline">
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
                    Voir les résultats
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

export function SortSelect() {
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
        ['surface_desc', 'Plus grandes surfaces'],
      ]}
    />
  );
}
