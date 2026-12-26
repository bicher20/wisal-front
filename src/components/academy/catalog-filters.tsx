'use client';

import { Button, Drawer, Input, TextField } from '@heroui/react';
import { Label } from '@/components/ui/field-label';
import { Funnel, MagnifyingGlass } from '@phosphor-icons/react/dist/ssr';
import { parseAsString, useQueryStates } from 'nuqs';
import { useState, useTransition } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import type { AcademyMeta } from '@/lib/academy/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { fromPairs, isAmount, toPairs } from '@/lib/content/cities';

const parsers = {
  q: parseAsString,
  theme: parseAsString,
  format: parseAsString,
  audience: parseAsString,
  city: parseAsString,
  mois: parseAsString,
  prix: parseAsString,
  sort: parseAsString,
  page: parseAsString,
};

/** Valeurs par défaut ; liste modifiable dans l'admin (Libellés et listes > Listes d’options). */
// @dictionnaire budget.formation
const PRICES_DEFAULT: [string, string][] = [
  ['gratuit', 'Gratuites'],
  ['1000', 'Jusqu’à 1 000 MAD'],
  ['3000', 'Jusqu’à 3 000 MAD'],
  ['6000', 'Jusqu’à 6 000 MAD'],
];

/** Les 12 prochains mois (« 2026-03 » → « mars 2026 ») : un catalogue de formations se parcourt par mois. */
function nextMonths(): [string, string][] {
  const out: [string, string][] = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
    out.push([key, label.charAt(0).toUpperCase() + label.slice(1)]);
  }
  return out;
}

/** Filtres du catalogue Academy écrits dans l'URL ; panneau depuis le bas sur mobile (même modèle qu'Immo et Equip). */
export function AcademyFilters({ meta }: { meta: AcademyMeta }) {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  const PRICES = toPairs(dictionary.free('budget.formation', fromPairs(PRICES_DEFAULT), (v) => v === 'gratuit' || isAmount(v)));
  const allCities = useDictionary().t('commun.toutes_villes', 'Toutes les villes');
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState(q.q ?? '');
  const set = (patch: Partial<Record<keyof typeof parsers, string | null>>) => startTransition(() => void setQ({ ...patch, page: null }));
  const active = [q.q, q.theme, q.format, q.audience, q.city, q.mois, q.prix].filter(Boolean).length;

  const body = (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
      <form
        role="search"
        className="sm:col-span-2 lg:col-span-2"
        onSubmit={(e) => {
          e.preventDefault();
          set({ q: search.trim() || null });
        }}
      >
        <TextField value={search} onChange={setSearch} className="w-full">
          <Label className="text-xs font-medium text-subtle-2">{tf('filtre.formation.rechercher', 'Rechercher')}</Label>
          <div className="relative">
            <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle-2" aria-hidden />
            <Input type="search" placeholder={tf('filtre.formation.implant_endodontie_formateur_organisme', 'Implant, endodontie, formateur, organisme…')} className="h-11 w-full pl-9" />
          </div>
        </TextField>
      </form>
      <FilterSelect label={tf('filtre.formation.theme', 'Thème')} value={q.theme} onChange={(v) => set({ theme: v })} options={Object.entries(meta.themes)} allLabel={tf('filtre.formation.tous_les_themes', 'Tous les thèmes')} />
      <FilterSelect label={tf('filtre.formation.format', 'Format')} value={q.format} onChange={(v) => set({ format: v })} options={Object.entries(meta.formats)} allLabel={tf('filtre.formation.tous_les_formats', 'Tous les formats')} />
      <FilterSelect label={tf('filtre.formation.ville', 'Ville')} value={q.city} onChange={(v) => set({ city: v })} options={meta.cities.map((c) => [c, c])} allLabel={allCities} />
      <FilterSelect label={tf('filtre.formation.quand', 'Quand')} value={q.mois} onChange={(v) => set({ mois: v })} options={nextMonths()} allLabel={tf('filtre.formation.toutes_les_dates', 'Toutes les dates')} />
      <FilterSelect label={tf('filtre.formation.prix', 'Prix')} value={q.prix} onChange={(v) => set({ prix: v })} options={PRICES} allLabel={tf('filtre.formation.tous_les_prix', 'Tous les prix')} />
      <FilterSelect label={tf('filtre.formation.public', 'Public')} value={q.audience} onChange={(v) => set({ audience: v })} options={Object.entries(meta.audiences)} allLabel={tf('filtre.formation.tous_les_publics', 'Tous les publics')} />
    </div>
  );

  const clear = () => {
    setSearch('');
    set({ q: null, theme: null, format: null, audience: null, city: null, mois: null, prix: null });
  };

  return (
    <div aria-busy={pending}>
      <div className="hidden rounded-[var(--radius)] shadow-card bg-card p-4  lg:block">
        {body}
        {active > 0 && (
          <button type="button" onClick={clear} className="mt-3 text-sm font-semibold text-brand-ink hover:underline">
            {tf('filtre.formation.effacer_les_filtres', 'Effacer les filtres')}</button>
        )}
      </div>
      {/* Téléphone : filtres et tri sur une ligne, les résultats remontent d'autant */}
      <div className="grid grid-cols-2 gap-2 lg:hidden">
        <Drawer>
          <Button variant="outline" className="h-full min-h-11 w-full bg-card font-semibold">
            <Funnel size={18} aria-hidden /> {' '}{tf('filtre.formation.filtres', 'Filtres')}{active ? ` (${active})` : ''}
          </Button>
          <Drawer.Backdrop>
            <Drawer.Content placement="bottom">
              <Drawer.Dialog className="max-h-[90dvh]">
                <Drawer.CloseTrigger aria-label={tf('filtre.formation.fermer_les_filtres', 'Fermer les filtres')} />
                <Drawer.Header>
                  <Drawer.Heading>{tf('filtre.formation.filtres', 'Filtres')}</Drawer.Heading>
                </Drawer.Header>
                <Drawer.Body className="overflow-y-auto">{body}</Drawer.Body>
                <Drawer.Footer className="flex gap-2">
                  {active > 0 && (
                    <Button variant="secondary" onPress={clear} className="h-12">
                      {tf('filtre.formation.effacer', 'Effacer')}</Button>
                  )}
                  <Button slot="close" isPending={pending} className="h-12 flex-1 bg-brand font-semibold text-white">
                    {tf('filtre.formation.voir_les_formations', 'Voir les formations')}</Button>
                </Drawer.Footer>
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
        <AcademySort compact />
      </div>
    </div>
  );
}

/** `compact` : dans la barre du téléphone ; sinon à droite du titre, au bureau. */
export function AcademySort({ compact = false }: { compact?: boolean }) {
  const { t: tf } = useDictionary();
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  return (
    <FilterSelect
      label={tf('filtre.formation.trier_par', 'Trier par')}
      compact={compact} className={compact ? '' : 'sm:w-56'}
      value={q.sort}
      onChange={(v) => void setQ({ sort: v, page: null })}
      allLabel={tf('filtre.formation.prochaines_dates', 'Prochaines dates')}
      options={[
        ['price_asc', tf('filtre.formation.prix_croissant', 'Prix croissant')],
        ['recent', tf('filtre.formation.nouveautes', 'Nouveautés')],
      ]}
    />
  );
}
