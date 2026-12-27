'use client';

import { parseAsString, useQueryStates } from 'nuqs';
import { useTransition } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import type { ImmoMeta } from '@/lib/immo/types';
import { useCities, useDictionary } from '@/lib/content/use-dictionary';
import { fromPairs, isAmount, toPairs } from '@/lib/content/cities';
import { formatNumber } from '@/lib/format';
import { BarreFiltres } from '@/components/search/barre-filtres';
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
 * la page serveur relit l'URL et renvoie les résultats. Les filtres secondaires sont dans un panneau (BarreFiltres).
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

  const ville = select(tf('filtre.immo.ville', 'Ville'), 'city', CITIES.map((c) => [c, c]), allCities);
  const bien = select(tf('filtre.immo.type_de_bien', 'Type de bien'), 'category', Object.entries(meta.categories), tf('filtre.immo.tous_les_biens', 'Tous les biens'));
  const budget = select(tf('filtre.immo.budget_max', 'Budget max'), 'maxPrice', BUDGETS, tf('filtre.immo.sans_limite', 'Sans limite'));
  const essentiels = (
    <>
      {ville}
      {select(tf('filtre.immo.type_de_transaction', 'Type de transaction'), 'transaction', Object.entries(meta.transactions).map(([v, l]) => [v, SHORT_TX[v] ?? l]), tf('filtre.immo.tout', 'Tout'))}
      {bien}
      {budget}
    </>
  );
  /** Filtres du panneau seulement : leur nombre s'affiche sur « Plus de filtres ». */
  const caches = [q.minSurface, q.elevator, q.parking].filter(Boolean).length;

  const body = (
    <div className="grid gap-4">
      <div role="group" aria-label={tf('filtre.immo.type_de_transaction', 'Type de transaction')} className="grid grid-cols-2 gap-1 rounded-2xl bg-page p-1">
        {[['', tf('filtre.immo.tout', 'Tout')], ...Object.entries(meta.transactions)].map(([v, l]) => {
          const on = (q.transaction ?? '') === v;
          return (
            <button key={v} type="button" aria-pressed={on} onClick={() => set({ transaction: v || null })} className={`h-11 rounded-xl px-3 text-sm font-medium transition-colors ${on ? 'bg-card text-ink shadow-card' : 'text-subtle hover:text-ink'}`}>
              {SHORT_TX[v] ?? l}
            </button>
          );
        })}
      </div>
      {ville}
      {bien}
      {budget}
      {select(tf('filtre.immo.surface_min', 'Surface min'), 'minSurface', [['50', '50 m²'], ['80', '80 m²'], ['120', '120 m²'], ['200', '200 m²']], tf('filtre.immo.toutes_surfaces', 'Toutes'))}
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
        <button type="button" onClick={() => set({ city: null, transaction: null, category: null, maxPrice: null, minSurface: null, elevator: null, parking: null })} className="h-11 justify-self-start px-2 text-sm font-semibold text-brand-ink hover:underline">
          {tf('filtre.immo.effacer_les_filtres', 'Effacer les filtres')}</button>
      )}
    </div>
  );

  return (
    <div aria-busy={pending}>
      <BarreFiltres essentiels={essentiels} tous={body} actifs={active} actifsCaches={caches} tri={<SortSelect compact />} pending={pending} textes={{ filtres: tf('filtre.immo.filtres', 'Filtres'), fermer: tf('filtre.immo.fermer_les_filtres', 'Fermer les filtres'), voir: tf('filtre.immo.voir_les_resultats', 'Voir les résultats') }} />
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
