'use client';

import { Funnel, X } from '@phosphor-icons/react/dist/ssr';
import { parseAsString, useQueryStates } from 'nuqs';
import { useState, useTransition } from 'react';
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

const CITIES = ['Casablanca', 'Rabat', 'Marrakech', 'Tanger', 'Fès', 'Agadir', 'Meknès', 'Oujda', 'Kénitra', 'Tétouan'];

/**
 * Filtres de recherche Immo : chaque choix est écrit dans l'URL (partageable, retour arrière),
 * la page serveur relit l'URL et renvoie les résultats. Sur mobile, les filtres s'ouvrent dans un panneau.
 */
export function ImmoFilters({ meta }: { meta: ImmoMeta }) {
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const set = (patch: Partial<Record<keyof typeof parsers, string | null>>) => startTransition(() => void setQ({ ...patch, page: null }));
  const active = [q.city, q.transaction, q.category, q.maxPrice, q.minSurface, q.elevator, q.parking].filter(Boolean).length;

  const select = (label: string, key: keyof typeof parsers, options: [string, string][], placeholder: string) => (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-subtle-2">
      {label}
      <select
        value={q[key] ?? ''}
        onChange={(e) => set({ [key]: e.target.value || null })}
        className="h-11 w-full rounded-[var(--field-radius)] border border-line bg-card px-3 text-sm text-ink"
      >
        <option value="">{placeholder}</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );

  const body = (
    <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
      <div role="radiogroup" aria-label="Type de transaction" className="flex flex-wrap gap-1 rounded-full bg-page p-1 sm:col-span-2 lg:col-span-1">
        {[['', 'Tout'], ...Object.entries(meta.transactions)].map(([v, l]) => {
          const on = (q.transaction ?? '') === v;
          return (
            <button key={v} type="button" role="radio" aria-checked={on} onClick={() => set({ transaction: v || null })} className={`h-9 rounded-full px-3 text-sm font-medium transition-colors ${on ? 'bg-card text-ink shadow-card' : 'text-subtle hover:text-ink'}`}>
              {l.replace(' / partage de cabinet', '')}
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
        <button type="button" onClick={() => setOpen(true)} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-card text-sm font-semibold text-ink">
          <Funnel size={18} aria-hidden /> Filtres{active ? ` (${active})` : ''}
        </button>
        {open && (
          <div role="dialog" aria-modal="true" aria-label="Filtres" className="fixed inset-0 z-50 flex flex-col bg-card">
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <span className="font-display text-lg font-bold">Filtres</span>
              <button type="button" aria-label="Fermer les filtres" onClick={() => setOpen(false)} className="flex size-11 items-center justify-center rounded-xl hover:bg-page"><X size={22} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{body}</div>
            <div className="border-t border-line p-4">
              <button type="button" onClick={() => setOpen(false)} className="h-12 w-full rounded-xl bg-brand font-semibold text-white">Voir les résultats</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function SortSelect() {
  const [q, setQ] = useQueryStates(parsers, { shallow: false, scroll: false });
  return (
    <label className="flex items-center gap-2 text-sm text-subtle">
      <span className="sr-only sm:not-sr-only">Trier</span>
      <select value={q.sort ?? 'recent'} onChange={(e) => void setQ({ sort: e.target.value === 'recent' ? null : e.target.value, page: null })} className="h-11 rounded-xl border border-line bg-card px-3 text-sm text-ink">
        <option value="recent">Plus récentes</option>
        <option value="price_asc">Prix croissant</option>
        <option value="price_desc">Prix décroissant</option>
        <option value="surface_desc">Plus grandes surfaces</option>
      </select>
    </label>
  );
}
