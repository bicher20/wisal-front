'use client';

import { Button, Drawer } from '@heroui/react';
import { Funnel } from '@phosphor-icons/react/dist/ssr';
import { parseAsString, useQueryStates } from 'nuqs';
import { useTransition } from 'react';
import { FilterSelect } from '@/components/ui/filter-select';
import type { TransferMeta } from '@/lib/transfer/types';
import { useCities, useDictionary } from '@/lib/content/use-dictionary';
import { fromPairs, isAmount, toPairs } from '@/lib/content/cities';
import { formatNumber } from '@/lib/format';
import { ActiveFilters, type ActiveFilter } from '@/components/search/active-filters';

const parsers = { city: parseAsString, transaction: parseAsString, category: parseAsString, revenueRange: parseAsString, minChairs: parseAsString, maxPrice: parseAsString, q: parseAsString, sort: parseAsString, page: parseAsString };

/** Filtres retirables un à un (pastilles « filtres actifs ») ; le tri n'en fait pas partie. */
const FILTER_KEYS = ['q', 'city', 'transaction', 'category', 'revenueRange', 'minChairs', 'maxPrice'] as const;

/** Valeurs par défaut ; liste modifiable dans l'admin (Libellés et listes > Listes d’options). */
// @dictionnaire option.fauteuils
const CHAIRS_DEFAULT: [string, string][] = [['1', '1 fauteuil et plus'], ['2', '2 fauteuils et plus'], ['3', '3 fauteuils et plus'], ['4', '4 fauteuils et plus']];
/** Valeurs par défaut ; liste modifiable dans l'admin (Libellés et listes > Listes d’options). */
// @dictionnaire budget.cession
const MAX_PRICES_DEFAULT: [string, string][] = [['500000', 'Jusqu’à 500 000 MAD'], ['1000000', 'Jusqu’à 1 M MAD'], ['2000000', 'Jusqu’à 2 M MAD'], ['4000000', 'Jusqu’à 4 M MAD']];

/** Filtres Transfer écrits dans l'URL ; panneau depuis le bas sur mobile, comme Immo. */
export function TransferFilters({ meta }: { meta: TransferMeta }) {
  const { t: tf } = useDictionary();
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
  // Pastilles des filtres actifs (recherche libre comprise), libellés lisibles
  const chipLabel: Record<(typeof FILTER_KEYS)[number], (v: string) => string> = {
    q: (v) => tf('filtres_actifs.recherche', '« {q} »', { q: v }),
    city: (v) => v,
    transaction: (v) => meta.transactions[v] ?? v,
    category: (v) => meta.practiceTypes[v] ?? v,
    revenueRange: (v) => meta.revenueRanges[v] ?? v,
    minChairs: (v) => CHAIRS.find(([k]) => k === v)?.[1] ?? v,
    maxPrice: (v) => MAX_PRICES.find(([k]) => k === v)?.[1] ?? tf('filtres_actifs.budget_max', 'Jusqu’à {montant} MAD', { montant: formatNumber(Number(v)) }),
  };
  const chips: ActiveFilter[] = FILTER_KEYS.flatMap((k) => (q[k] ? [{ key: k, label: chipLabel[k](q[k]) }] : []));

  const body = (
    <div className="grid gap-3 sm:grid-cols-3">
      <FilterSelect label={tf('filtre.cession.ville', 'Ville')} value={q.city} onChange={(v) => set({ city: v })} options={CITIES.map((c) => [c, c])} allLabel={allCities} />
      <FilterSelect label={tf('filtre.cession.type_d_operation', 'Type d’opération')} value={q.transaction} onChange={(v) => set({ transaction: v })} options={txOptions} allLabel={tf('filtre.cession.toutes_les_operations', 'Toutes les opérations')} />
      <FilterSelect label={tf('filtre.cession.activite', 'Activité')} value={q.category} onChange={(v) => set({ category: v })} options={Object.entries(meta.practiceTypes)} allLabel={tf('filtre.cession.toutes_les_activites', 'Toutes les activités')} />
      <FilterSelect label={tf('filtre.cession.chiffre_d_affaires', 'Chiffre d’affaires')} value={q.revenueRange} onChange={(v) => set({ revenueRange: v })} options={Object.entries(meta.revenueRanges)} allLabel={tf('filtre.cession.tous_les_ca', 'Tous les CA')} />
      <FilterSelect label={tf('filtre.cession.fauteuils', 'Fauteuils')} value={q.minChairs} onChange={(v) => set({ minChairs: v })} options={CHAIRS} allLabel={tf('filtre.cession.indifferent', 'Indifférent')} />
      <FilterSelect label={tf('filtre.cession.prix_affiche', 'Prix affiché')} value={q.maxPrice} onChange={(v) => set({ maxPrice: v })} options={MAX_PRICES} allLabel={tf('filtre.cession.tous_les_prix', 'Tous les prix')} />
      {active > 0 && (
        <button type="button" onClick={() => set({ city: null, transaction: null, category: null, revenueRange: null, minChairs: null, maxPrice: null })} className="h-11 justify-self-start px-1 text-sm font-semibold text-brand-ink hover:underline sm:col-span-3">
          {tf('filtre.cession.effacer_les_filtres', 'Effacer les filtres')}</button>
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
            <Funnel size={18} aria-hidden /> {' '}{tf('filtre.cession.filtres', 'Filtres')}{active ? ` (${active})` : ''}
          </Button>
          <Drawer.Backdrop>
            <Drawer.Content placement="bottom">
              <Drawer.Dialog className="max-h-[90dvh]">
                <Drawer.CloseTrigger aria-label={tf('filtre.cession.fermer_les_filtres', 'Fermer les filtres')} />
                <Drawer.Header>
                  <Drawer.Heading>{tf('filtre.cession.filtres', 'Filtres')}</Drawer.Heading>
                </Drawer.Header>
                <Drawer.Body className="overflow-y-auto">{body}</Drawer.Body>
                <Drawer.Footer>
                  <Button slot="close" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">
                    {tf('filtre.cession.voir_les_cabinets', 'Voir les cabinets')}</Button>
                </Drawer.Footer>
              </Drawer.Dialog>
            </Drawer.Content>
          </Drawer.Backdrop>
        </Drawer>
        <TransferSort compact />
      </div>
      <div className="mt-3 empty:hidden">
        <ActiveFilters filters={chips} onRemove={(k) => set({ [k]: null })} onReset={() => set(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])))} />
      </div>
    </div>
  );
}

/** `compact` : dans la barre du téléphone ; sinon à droite du titre, au bureau. */
export function TransferSort({ compact = false }: { compact?: boolean }) {
  const { t: tf } = useDictionary();
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  // Avec une recherche libre, l'API trie par pertinence par défaut : « Plus récentes » devient un choix explicite
  const recent = tf('filtre.cession.plus_recentes', 'Plus récentes');
  return (
    <FilterSelect
      label={tf('filtre.cession.trier_par', 'Trier par')}
      compact={compact} className={compact ? '' : 'sm:w-56'}
      value={q.sort}
      onChange={(v) => void setQ({ sort: v, page: null })}
      allLabel={q.q ? tf('filtre.cession.pertinence', 'Pertinence') : recent}
      options={[
        ...(q.q ? [['recent', recent] as [string, string]] : []),
        ['price_asc', tf('filtre.cession.prix_croissant', 'Prix croissant')],
        ['price_desc', tf('filtre.cession.prix_decroissant', 'Prix décroissant')],
      ]}
    />
  );
}
