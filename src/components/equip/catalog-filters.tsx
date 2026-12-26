'use client';

import { Button, Drawer, Input, TextField } from '@heroui/react';
import { Label } from '@/components/ui/field-label';
import { Funnel, MagnifyingGlass } from '@phosphor-icons/react/dist/ssr';
import { parseAsString, useQueryStates } from 'nuqs';
import { useState, useTransition } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import { CONDITION_LABEL } from '@/lib/equip/labels';
import type { Category } from '@/lib/equip/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { fromPairs, isAmount, toPairs } from '@/lib/content/cities';

const parsers = {
  q: parseAsString,
  category: parseAsString,
  brand: parseAsString,
  condition: parseAsString,
  maxPrice: parseAsString,
  sort: parseAsString,
  page: parseAsString,
};

/** Valeurs par défaut ; liste modifiable dans l'admin (Libellés et listes > Listes d’options). */
// @dictionnaire budget.equip
const BUDGETS_DEFAULT: [string, string][] = [
  ['10000', '10 000 MAD'],
  ['50000', '50 000 MAD'],
  ['100000', '100 000 MAD'],
  ['200000', '200 000 MAD'],
];

/** Filtres du catalogue écrits dans l'URL (partageable, bouton retour) ; panneau depuis le bas sur mobile. */
export function CatalogFilters({ categories, brands, showCondition = true }: { categories: Category[]; brands: string[]; showCondition?: boolean }) {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  const BUDGETS = toPairs(dictionary.free('budget.equip', fromPairs(BUDGETS_DEFAULT), isAmount));
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState(q.q ?? '');
  const set = (patch: Partial<Record<keyof typeof parsers, string | null>>) => startTransition(() => void setQ({ ...patch, page: null }));
  const active = [q.q, q.category, q.brand, q.condition, q.maxPrice].filter(Boolean).length;
  const catOptions: [string, string][] = categories.flatMap((c) => [[c.slug, c.name] as [string, string], ...c.children.map((s) => [s.slug, `— ${s.name}`] as [string, string])]);

  const body = (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))] lg:items-end">
      <form
        role="search"
        className="sm:col-span-2 lg:col-span-1"
        onSubmit={(e) => {
          e.preventDefault();
          set({ q: search.trim() || null });
        }}
      >
        <TextField value={search} onChange={setSearch} className="w-full">
          <Label className="text-xs font-medium text-subtle-2">{tf('filtre.equipement.rechercher', 'Rechercher')}</Label>
          <div className="relative">
            <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle-2" aria-hidden />
            <Input type="search" placeholder={tf('filtre.equipement.autoclave_scanner_marque', 'Autoclave, scanner, marque…')} className="h-11 w-full pl-9" />
          </div>
        </TextField>
      </form>
      <FilterSelect label={tf('filtre.equipement.categorie', 'Catégorie')} value={q.category} onChange={(v) => set({ category: v })} options={catOptions} allLabel={tf('filtre.equipement.toutes_les_categories', 'Toutes les catégories')} />
      <FilterSelect label={tf('filtre.equipement.marque', 'Marque')} value={q.brand} onChange={(v) => set({ brand: v })} options={brands.map((b) => [b, b])} allLabel={tf('filtre.equipement.toutes_les_marques', 'Toutes les marques')} />
      {showCondition && (
        <FilterSelect label={tf('filtre.equipement.etat', 'État')} value={q.condition} onChange={(v) => set({ condition: v })} options={Object.entries(CONDITION_LABEL)} allLabel={tf('filtre.equipement.tous_les_etats', 'Tous les états')} />
      )}
      <FilterSelect label={tf('filtre.equipement.budget_max', 'Budget max')} value={q.maxPrice} onChange={(v) => set({ maxPrice: v })} options={BUDGETS} allLabel={tf('filtre.equipement.sans_limite', 'Sans limite')} />
    </div>
  );

  return (
    <div aria-busy={pending}>
      <div className="hidden rounded-[var(--radius)] shadow-card bg-card p-4  lg:block">
        {body}
        {active > 0 && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              set({ q: null, category: null, brand: null, condition: null, maxPrice: null });
            }}
            className="mt-3 text-sm font-semibold text-brand-ink hover:underline"
          >
            {tf('filtre.equipement.effacer_les_filtres', 'Effacer les filtres')}</button>
        )}
      </div>
      {/* Téléphone : filtres et tri sur une ligne, les résultats remontent d'autant */}
      <div className="grid grid-cols-2 gap-2 lg:hidden">
        <Drawer>
          <Button variant="outline" className="h-full min-h-11 w-full bg-card font-semibold">
            <Funnel size={18} aria-hidden /> {' '}{tf('filtre.equipement.filtres', 'Filtres')}{active ? ` (${active})` : ''}
          </Button>
          <Drawer.Backdrop>
            <Drawer.Content placement="bottom">
              <Drawer.Dialog className="max-h-[90dvh]">
                <Drawer.CloseTrigger aria-label={tf('filtre.equipement.fermer_les_filtres', 'Fermer les filtres')} />
                <Drawer.Header>
                  <Drawer.Heading>{tf('filtre.equipement.filtres', 'Filtres')}</Drawer.Heading>
                </Drawer.Header>
                <Drawer.Body className="overflow-y-auto">{body}</Drawer.Body>
                <Drawer.Footer>
                  <Button slot="close" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">
                    {tf('filtre.equipement.voir_les_resultats', 'Voir les résultats')}</Button>
                </Drawer.Footer>
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
        <CatalogSort compact />
      </div>
    </div>
  );
}

/** `compact` : dans la barre du téléphone ; sinon à droite du titre, au bureau. */
export function CatalogSort({ compact = false }: { compact?: boolean }) {
  const { t: tf } = useDictionary();
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  return (
    <FilterSelect
      label={tf('filtre.equipement.trier_par', 'Trier par')}
      compact={compact} className={compact ? '' : 'sm:w-56'}
      value={q.sort}
      onChange={(v) => void setQ({ sort: v, page: null })}
      allLabel={tf('filtre.equipement.recommandes', 'Recommandés')}
      options={[
        ['price_asc', tf('filtre.equipement.prix_croissant', 'Prix croissant')],
        ['price_desc', tf('filtre.equipement.prix_decroissant', 'Prix décroissant')],
        ['recent', tf('filtre.equipement.nouveautes', 'Nouveautés')],
      ]}
    />
  );
}
