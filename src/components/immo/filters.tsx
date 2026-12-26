'use client';

import { Funnel } from '@phosphor-icons/react/dist/ssr';
import { parseAsString, useQueryStates } from 'nuqs';
import { Button, Drawer } from '@heroui/react';
import { useTransition } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import type { ImmoMeta } from '@/lib/immo/types';
import { useCities, useDictionary } from '@/lib/content/use-dictionary';
import { fromPairs, isAmount, toPairs } from '@/lib/content/cities';
import { formatNumber } from '@/lib/format';
import { ActiveFilters, type ActiveFilter } from '@/components/search/active-filters';

const parsers = {
  city: parseAsString,
  transaction: parseAsString,
  category: parseAsString,
  maxPrice: parseAsString,
  minSurface: parseAsString,
  elevator: parseAsString,
  parking: parseAsString,
  q: parseAsString,
  sort: parseAsString,
  page: parseAsString,
};

/** Filtres retirables un à un (pastilles « filtres actifs ») ; le tri n'en fait pas partie. */
const FILTER_KEYS = ['q', 'city', 'transaction', 'category', 'maxPrice', 'minSurface', 'elevator', 'parking'] as const;

/** Libellés courts (boutons) ; modifiables dans l'admin (Libellés et listes > Formulaires et filtres). */
// @dictionnaire option.transaction_courte
const SHORT_TX_DEFAULT: Record<string, string> = { lease_transfer: 'Cession de bail', part_time: 'Temps partiel' };


/**
 * Filtres de recherche Immo : chaque choix est écrit dans l'URL (partageable, retour arrière),
 * la page serveur relit l'URL et renvoie les résultats. Sur mobile, les filtres s'ouvrent dans un panneau.
 */
/** Budgets par défaut ; liste modifiable dans l'admin (Libellés et listes > Listes d’options). */
// @dictionnaire budget.immo
const BUDGETS_DEFAULT: [string, string][] = [['10000', '10 000 MAD'], ['20000', '20 000 MAD'], ['30000', '30 000 MAD'], ['1000000', '1 000 000 MAD'], ['3000000', '3 000 000 MAD']];

export function ImmoFilters({ meta }: { meta: ImmoMeta }) {
  const { t: tf, record } = useDictionary();
  const SHORT_TX = record('option.transaction_courte', SHORT_TX_DEFAULT);
  // Villes : liste unique modifiable dans l'admin (Libellés et listes > Villes proposées)
  const CITIES = useCities();
  const BUDGETS = toPairs(useDictionary().free('budget.immo', fromPairs(BUDGETS_DEFAULT), isAmount));
  const allCities = useDictionary().t('commun.toutes_villes', 'Toutes les villes');
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<Record<keyof typeof parsers, string | null>>) => startTransition(() => void setQ({ ...patch, page: null }));
  const active = [q.city, q.transaction, q.category, q.maxPrice, q.minSurface, q.elevator, q.parking].filter(Boolean).length;
  // Pastilles des filtres actifs (recherche libre comprise), libellés lisibles
  const chipLabel: Record<(typeof FILTER_KEYS)[number], (v: string) => string> = {
    q: (v) => tf('filtres_actifs.recherche', '« {q} »', { q: v }),
    city: (v) => v,
    transaction: (v) => SHORT_TX[v] ?? meta.transactions[v] ?? v,
    category: (v) => meta.categories[v] ?? v,
    maxPrice: (v) => BUDGETS.find(([k]) => k === v)?.[1] ?? tf('filtres_actifs.budget_max', 'Jusqu’à {montant} MAD', { montant: formatNumber(Number(v)) }),
    minSurface: (v) => tf('filtres_actifs.surface_min', '{surface} m² et plus', { surface: v }),
    elevator: () => tf('filtre.immo.ascenseur', 'Ascenseur'),
    parking: () => tf('filtre.immo.parking', 'Parking'),
  };
  const chips: ActiveFilter[] = FILTER_KEYS.flatMap((k) => (q[k] ? [{ key: k, label: chipLabel[k](q[k]) }] : []));

  const select = (label: string, key: keyof typeof parsers, options: [string, string][], placeholder: string) => (
    <FilterSelect label={label} value={q[key]} onChange={(v) => set({ [key]: v })} options={options} allLabel={placeholder} />
  );

  const body = (
    <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
      <div role="group" aria-label={tf('filtre.immo.type_de_transaction', 'Type de transaction')} className="grid grid-cols-2 gap-1 rounded-2xl bg-page p-1 sm:col-span-2 lg:col-span-1 lg:flex lg:flex-wrap lg:rounded-full">
        {[['', tf('filtre.immo.tout', 'Tout')], ...Object.entries(meta.transactions)].map(([v, l]) => {
          const on = (q.transaction ?? '') === v;
          return (
            <button key={v} type="button" aria-pressed={on} onClick={() => set({ transaction: v || null })} className={`h-10 rounded-xl px-3 text-sm font-medium transition-colors lg:h-9 lg:rounded-full ${on ? 'bg-card text-ink shadow-card' : 'text-subtle hover:text-ink'}`}>
              {SHORT_TX[v] ?? l}
            </button>
          );
        })}
      </div>
      <div className="lg:w-44">{select(tf('filtre.immo.ville', 'Ville'), 'city', CITIES.map((c) => [c, c]), allCities)}</div>
      <div className="lg:w-52">{select(tf('filtre.immo.type_de_bien', 'Type de bien'), 'category', Object.entries(meta.categories), tf('filtre.immo.tous_les_biens', 'Tous les biens'))}</div>
      <div className="lg:w-44">{select(tf('filtre.immo.budget_max', 'Budget max'), 'maxPrice', BUDGETS, tf('filtre.immo.sans_limite', 'Sans limite'))}</div>
      <div className="lg:w-40">{select(tf('filtre.immo.surface_min', 'Surface min'), 'minSurface', [['50', '50 m²'], ['80', '80 m²'], ['120', '120 m²'], ['200', '200 m²']], tf('filtre.immo.toutes_surfaces', 'Toutes'))}</div>
      <div className="flex gap-2">
        {(['elevator', 'parking'] as const).map((k) => {
          const on = q[k] === 'true';
          return (
            <button key={k} type="button" aria-pressed={on} onClick={() => set({ [k]: on ? null : 'true' })} className={`h-11 rounded-full border px-4 text-sm font-medium transition-colors ${on ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-card text-subtle hover:text-ink'}`}>
              {k === 'elevator' ? tf('filtre.immo.ascenseur', 'Ascenseur') : tf('filtre.immo.parking', 'Parking')}
            </button>
          );
        })}
      </div>
      {active > 0 && (
        <button type="button" onClick={() => set({ city: null, transaction: null, category: null, maxPrice: null, minSurface: null, elevator: null, parking: null })} className="h-11 px-2 text-sm font-semibold text-brand-ink hover:underline">
          {tf('filtre.immo.effacer_les_filtres', 'Effacer les filtres')}</button>
      )}
    </div>
  );

  return (
    <div aria-busy={pending}>
      <div className="hidden rounded-[var(--radius)] shadow-card bg-card p-4  lg:block">{body}</div>
      {/* Téléphone : filtres et tri sur une ligne, les résultats remontent d'autant */}
      <div className="grid grid-cols-2 gap-2 lg:hidden">
        <Drawer>
          <Button variant="outline" className="h-full min-h-11 w-full bg-card font-semibold">
            <Funnel size={18} aria-hidden /> {' '}{tf('filtre.immo.filtres', 'Filtres')}{active ? ` (${active})` : ''}
          </Button>
          <Drawer.Backdrop>
            <Drawer.Content placement="bottom">
              <Drawer.Dialog className="max-h-[90dvh]">
                <Drawer.CloseTrigger aria-label={tf('filtre.immo.fermer_les_filtres', 'Fermer les filtres')} />
                <Drawer.Header>
                  <Drawer.Heading>{tf('filtre.immo.filtres', 'Filtres')}</Drawer.Heading>
                </Drawer.Header>
                <Drawer.Body className="overflow-y-auto">{body}</Drawer.Body>
                <Drawer.Footer>
                  <Button slot="close" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">
                    {tf('filtre.immo.voir_les_resultats', 'Voir les résultats')}</Button>
                </Drawer.Footer>
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
        <SortSelect compact />
      </div>
      <div className="mt-3 empty:hidden">
        <ActiveFilters filters={chips} onRemove={(k) => set({ [k]: null })} onReset={() => set(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])))} />
      </div>
    </div>
  );
}

/** `compact` : dans la barre du téléphone ; sinon à droite du titre, au bureau. */
export function SortSelect({ compact = false }: { compact?: boolean }) {
  const { t: tf } = useDictionary();
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  // Avec une recherche libre, l'API trie par pertinence par défaut : « Plus récentes » devient un choix explicite
  const recent = tf('filtre.immo.plus_recentes', 'Plus récentes');
  return (
    <FilterSelect
      label={tf('filtre.immo.trier_par', 'Trier par')}
      compact={compact} className={compact ? '' : 'sm:w-56'}
      value={q.sort}
      onChange={(v) => void setQ({ sort: v, page: null })}
      allLabel={q.q ? tf('filtre.immo.pertinence', 'Pertinence') : recent}
      options={[
        ...(q.q ? [['recent', recent] as [string, string]] : []),
        ['price_asc', tf('filtre.immo.prix_croissant', 'Prix croissant')],
        ['price_desc', tf('filtre.immo.prix_decroissant', 'Prix décroissant')],
        ['surface_desc', tf('filtre.immo.plus_grandes_surfaces', 'Plus grandes surfaces')],
      ]}
    />
  );
}
