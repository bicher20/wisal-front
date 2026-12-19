'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Switch } from '@heroui/react';
import { X } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { compareStore, removeItem, setCompare } from '@/lib/equip/compare-store';
import { compareValue } from '@/lib/equip/labels';
import type { CompareResult } from '@/lib/equip/types';
import { useHydrated } from '@/lib/session';
import { QuoteForm } from './quote-form';

/** Tableau comparatif : caractéristiques alignées, différences surlignées, devis groupé. */
export function CompareView() {
  const { t: tf } = useDictionary();
  const hydrated = useHydrated();
  const state = useSyncExternalStore(compareStore.subscribe, compareStore.get, compareStore.getServer);
  const [onlyDiff, setOnlyDiff] = useState(false);
  const ids = state.items.map((i) => i.id);
  const q = useQuery({
    queryKey: ['equip-compare', ids],
    enabled: hydrated && ids.length >= 2,
    queryFn: () => clientFetch<CompareResult>('/api/equip/compare', { body: { ids } }),
  });

  if (!hydrated) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;
  if (ids.length < 2)
    return (
      <div className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center">
        <p className="font-semibold text-ink">{ids.length === 1 ? tf('site.equipement.ajoutez_un_deuxieme_produit_pour', 'Ajoutez un deuxième produit pour comparer.') : tf('site.equipement.votre_comparateur_est_vide', 'Votre comparateur est vide.')}</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-subtle">{tf('site.equipement.touchez_comparer_sur_la_fiche_d_un', 'Touchez « Comparer » sur la fiche d’un produit : vous pouvez comparer jusqu’à 4 produits d’une même catégorie.')}</p>
        <Link href={ids.length === 1 ? `/equip?category=${state.items[0]!.category.slug}` : '/equip'} className="mt-5 inline-flex h-11 items-center rounded-xl bg-brand px-5 text-sm font-semibold text-white">
          {ids.length === 1 ? tf('site.equipement.voir_les_v', 'Voir les {categorie}', { categorie: state.items[0]!.category.name.toLowerCase() }) : tf('site.equipement.parcourir_le_catalogue', 'Parcourir le catalogue')}
        </Link>
      </div>
    );
  if (q.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;
  if (q.isError)
    return (
      <div role="alert" className="rounded-[var(--radius)] border border-line bg-card p-6 text-sm">
        <p className="text-ink">{errorMessage(q.error)}</p>
        <button type="button" onClick={() => setCompare({ items: [] })} className="mt-3 font-semibold text-brand-ink hover:underline">{tf('site.equipement.vider_le_comparateur', 'Vider le comparateur')}</button>
      </div>
    );

  const rows = onlyDiff ? q.data.rows.filter((r) => r.differs) : q.data.rows;
  const items = q.data.products.map((p) => state.items.find((i) => i.id === p.id) ?? { ...p, photo: null });
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-subtle">{state.items[0]!.category.name} · {items.length}{' ' + tf('site.equipement.produits', 'produits')}</p>
        <Switch isSelected={onlyDiff} onChange={setOnlyDiff}>
          <Switch.Content className="text-sm text-ink">
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            {tf('site.equipement.afficher_seulement_les_differences', 'Afficher seulement les différences')}</Switch.Content>
        </Switch>
      </div>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="w-full min-w-[560px] border-separate border-spacing-0 overflow-hidden rounded-[var(--radius)] border border-line bg-card text-sm">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-28 border-b border-line bg-card p-3 text-left align-bottom text-xs font-medium text-subtle-2 sm:w-48">{tf('site.equipement.produit_2', 'Produit')}</th>
              {items.map((i) => (
                <th key={i.id} scope="col" className="border-b border-l border-line p-3 text-left align-top font-normal">
                  <div className="relative mb-2 aspect-[4/3] overflow-hidden rounded-lg bg-page">{i.photo && <Image src={i.photo} alt="" fill sizes="200px" className="object-cover" />}</div>
                  <Link href={`/equip/${i.slug}`} className="font-semibold text-ink hover:text-brand-ink">{i.name}</Link>
                  <button type="button" onClick={() => setCompare(removeItem(state, i.id))} className="mt-1 flex items-center gap-1 text-xs font-semibold text-subtle hover:text-ink">
                    <X size={12} aria-hidden />{' ' + tf('site.equipement.retirer', 'Retirer')}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <th scope="row" className="sticky left-0 z-10 border-b border-line bg-card p-3 text-left font-medium text-subtle">{r.label ?? r.key}</th>
                {r.values.map((v, k) => (
                  <td key={k} className={`border-b border-l border-line p-3 ${r.differs ? 'bg-brand-soft/60 font-semibold text-ink' : 'text-ink'}`}>
                    {compareValue(r.key, v)}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={items.length + 1} className="p-6 text-center text-subtle">{tf('site.equipement.aucune_difference_entre_ces_produits', 'Aucune différence entre ces produits.')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="mx-auto w-full max-w-xl rounded-[var(--radius)] border border-line bg-card p-5 shadow-card">
        <QuoteForm productIds={ids} productName={tf('site.equipement.length_produits_compares', '{length} produits comparés', { length: items.length })} />
      </div>
    </div>
  );
}
