'use client';

import { Button, Drawer } from '@heroui/react';
import { Funnel } from '@phosphor-icons/react/dist/ssr';
import { parseAsString, useQueryStates } from 'nuqs';
import { useTransition } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import { CITIES } from '@/lib/transfer/labels';
import type { TransferMeta } from '@/lib/transfer/types';

const parsers = { city: parseAsString, transaction: parseAsString, category: parseAsString, sort: parseAsString, page: parseAsString };

/** Filtres Transfer écrits dans l'URL ; panneau depuis le bas sur mobile, comme Immo. */
export function TransferFilters({ meta }: { meta: TransferMeta }) {
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<Record<keyof typeof parsers, string | null>>) => startTransition(() => void setQ({ ...patch, page: null }));
  const active = [q.city, q.transaction, q.category].filter(Boolean).length;
  const txOptions = Object.entries(meta.transactions).filter(([k]) => k !== 'wanted');

  const body = (
    <div className="grid gap-3 sm:grid-cols-3">
      <FilterSelect label="Ville" value={q.city} onChange={(v) => set({ city: v })} options={CITIES.map((c) => [c, c])} allLabel="Toutes les villes" />
      <FilterSelect label="Type d’opération" value={q.transaction} onChange={(v) => set({ transaction: v })} options={txOptions} allLabel="Toutes les opérations" />
      <FilterSelect label="Activité" value={q.category} onChange={(v) => set({ category: v })} options={Object.entries(meta.practiceTypes)} allLabel="Toutes les activités" />
      {active > 0 && (
        <button type="button" onClick={() => set({ city: null, transaction: null, category: null })} className="h-11 justify-self-start px-1 text-sm font-semibold text-brand-ink hover:underline sm:col-span-3">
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
