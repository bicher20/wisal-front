'use client';

import { Button, Checkbox, Drawer, Input, TextField } from '@heroui/react';
import { Label } from '@/components/ui/field-label';
import { Funnel, MagnifyingGlass } from '@phosphor-icons/react/dist/ssr';
import { parseAsString, useQueryStates } from 'nuqs';
import { useState, useTransition } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import type { SupplyCategory } from '@/lib/supply/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { fromPairs, isAmount, toPairs } from '@/lib/content/cities';

const parsers = {
  q: parseAsString,
  categorie: parseAsString,
  marque: parseAsString,
  prixMax: parseAsString,
  enStock: parseAsString,
  promo: parseAsString,
  tri: parseAsString,
  page: parseAsString,
};
type Key = keyof typeof parsers;

/** Valeurs par défaut ; liste modifiable dans l'admin (Libellés et listes > Listes d’options). */
// @dictionnaire budget.fournitures
const BUDGETS_DEFAULT: [string, string][] = [
  ['100', '100 MAD'],
  ['250', '250 MAD'],
  ['500', '500 MAD'],
  ['1000', '1 000 MAD'],
  ['2500', '2 500 MAD'],
];

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <Checkbox isSelected={checked} onChange={onChange} className="flex h-11 items-center">
      <Checkbox.Content className="items-center gap-2 text-sm text-ink">
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
        {label}
      </Checkbox.Content>
    </Checkbox>
  );
}

/** Filtres du catalogue Supply écrits dans l'URL (partageables, bouton retour) ; panneau depuis le bas sur mobile. */
export function SupplyFilters({ categories, brands }: { categories: SupplyCategory[]; brands: string[] }) {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  const BUDGETS = toPairs(dictionary.free('budget.fournitures', fromPairs(BUDGETS_DEFAULT), isAmount));
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState(q.q ?? '');
  const set = (patch: Partial<Record<Key, string | null>>) => startTransition(() => void setQ({ ...patch, page: null }));
  const active = [q.q, q.categorie, q.marque, q.prixMax, q.enStock, q.promo].filter(Boolean).length;
  const catOptions: [string, string][] = categories.flatMap((c) => [[c.slug, c.name] as [string, string], ...c.children.map((s) => [s.slug, `— ${s.name}`] as [string, string])]);

  const body = (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))] lg:items-end">
      <form
        role="search"
        className="sm:col-span-2 lg:col-span-1"
        onSubmit={(e) => {
          e.preventDefault();
          set({ q: search.trim() || null });
        }}
      >
        <TextField value={search} onChange={setSearch} className="w-full">
          <Label className="text-xs font-medium text-subtle-2">{tf('filtre.fournitures.rechercher', 'Rechercher')}</Label>
          <div className="relative">
            <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle-2" aria-hidden />
            <Input type="search" placeholder={tf('filtre.fournitures.gants_composite_reference', 'Gants, composite, référence…')} className="h-11 w-full pl-9" />
          </div>
        </TextField>
      </form>
      <FilterSelect label={tf('filtre.fournitures.categorie', 'Catégorie')} value={q.categorie} onChange={(v) => set({ categorie: v })} options={catOptions} allLabel={tf('filtre.fournitures.toutes_les_categories', 'Toutes les catégories')} />
      <FilterSelect label={tf('filtre.fournitures.marque', 'Marque')} value={q.marque} onChange={(v) => set({ marque: v })} options={brands.map((b) => [b, b])} allLabel={tf('filtre.fournitures.toutes_les_marques', 'Toutes les marques')} />
      <FilterSelect label={tf('filtre.fournitures.prix_max', 'Prix max')} value={q.prixMax} onChange={(v) => set({ prixMax: v })} options={BUDGETS} allLabel={tf('filtre.fournitures.sans_limite', 'Sans limite')} />
      <div className="flex flex-wrap gap-x-5 sm:col-span-2 lg:col-span-4">
        <Toggle label={tf('filtre.fournitures.en_stock', 'En stock')} checked={q.enStock === '1'} onChange={(v) => set({ enStock: v ? '1' : null })} />
        <Toggle label={tf('filtre.fournitures.en_promotion', 'En promotion')} checked={q.promo === '1'} onChange={(v) => set({ promo: v ? '1' : null })} />
      </div>
    </div>
  );

  const clear = () => {
    setSearch('');
    set({ q: null, categorie: null, marque: null, prixMax: null, enStock: null, promo: null });
  };

  return (
    <div aria-busy={pending}>
      <div className="hidden rounded-[var(--radius)] shadow-card bg-card p-4  lg:block">
        {body}
        {active > 0 && (
          <button type="button" onClick={clear} className="mt-1 text-sm font-semibold text-brand-ink hover:underline">
            {tf('filtre.fournitures.effacer_les_filtres', 'Effacer les filtres')}</button>
        )}
      </div>
      {/* Téléphone : filtres et tri sur une ligne, les résultats remontent d'autant */}
      <div className="grid grid-cols-2 gap-2 lg:hidden">
        <Drawer>
          <Button variant="outline" className="h-full min-h-11 w-full bg-card font-semibold">
            <Funnel size={18} aria-hidden /> {' '}{tf('filtre.fournitures.filtres', 'Filtres')}{active ? ` (${active})` : ''}
          </Button>
          <Drawer.Backdrop>
            <Drawer.Content placement="bottom">
              <Drawer.Dialog className="max-h-[90dvh]">
                <Drawer.CloseTrigger aria-label={tf('filtre.fournitures.fermer_les_filtres', 'Fermer les filtres')} />
                <Drawer.Header>
                  <Drawer.Heading>{tf('filtre.fournitures.filtres', 'Filtres')}</Drawer.Heading>
                </Drawer.Header>
                <Drawer.Body className="overflow-y-auto">
                  {body}
                  {active > 0 && (
                    <button type="button" onClick={clear} className="mt-3 text-sm font-semibold text-brand-ink hover:underline">
                      {tf('filtre.fournitures.effacer_les_filtres', 'Effacer les filtres')}</button>
                  )}
                </Drawer.Body>
                <Drawer.Footer>
                  <Button slot="close" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">
                    {tf('filtre.fournitures.voir_les_resultats', 'Voir les résultats')}</Button>
                </Drawer.Footer>
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
        <SupplySort compact />
      </div>
    </div>
  );
}

/** `compact` : dans la barre du téléphone ; sinon à droite du titre, au bureau. */
export function SupplySort({ compact = false }: { compact?: boolean }) {
  const { t: tf } = useDictionary();
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  return (
    <FilterSelect
      label={tf('filtre.fournitures.trier_par', 'Trier par')}
      compact={compact} className={compact ? '' : 'sm:w-56'}
      value={q.tri}
      onChange={(v) => void setQ({ tri: v, page: null })}
      allLabel={tf('filtre.fournitures.recommandes', 'Recommandés')}
      options={[
        ['prix_croissant', tf('filtre.fournitures.prix_croissant', 'Prix croissant')],
        ['prix_decroissant', tf('filtre.fournitures.prix_decroissant', 'Prix décroissant')],
        ['nouveautes', tf('filtre.fournitures.nouveautes', 'Nouveautés')],
        ['mieux_notes', tf('filtre.fournitures.mieux_notes', 'Mieux notés')],
      ]}
    />
  );
}
