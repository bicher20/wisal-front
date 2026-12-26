import { dict } from '@/lib/content/dictionary';
import Link from 'next/link';
import { Suspense } from 'react';
import { Breadcrumb } from '@/components/breadcrumb';
import { formatNumber } from '@/lib/format';
import { getSupplyMeta, pickSupplyFilters, searchSupply } from '@/lib/supply/data';
import { formatMad } from '@/lib/supply/format';
import { SUPPLY_DEFAULT_HEADING } from '@/lib/seo/supply';
import { SupplyFilters, SupplySort } from './catalog-filters';
import { SupplyProductCard } from './product-card';
import { SupplyToolbar } from './toolbar';
import { Unavailable } from '@/components/unavailable';
import { StatsSearch } from '@/components/stats/stats-page';

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** En-tête Supply : fil d'Ariane, titre, panier. */
export function SupplyHeader({ title, subtitle, crumbs = [] }: { title: string; subtitle?: string; crumbs?: { href?: string; label: string }[] }) {
  return (
    <div className="flex flex-col gap-3">
      <Breadcrumb items={[{ rubric: 'supply', ...(crumbs.length ? { href: '/supply' } : {}) }, ...crumbs]} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 max-w-2xl text-sm text-subtle sm:text-base">{subtitle}</p>}
        </div>
        <SupplyToolbar />
      </div>
    </div>
  );
}

/** En-tête du catalogue pendant la lecture de la catégorie : mêmes blocs et mêmes hauteurs, textes masqués. */
export function SupplyHeaderSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy>
      <Breadcrumb items={[{ rubric: 'supply' }]} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div aria-hidden>
          <p className="w-fit animate-pulse select-none rounded-lg bg-card text-2xl font-bold text-transparent sm:text-3xl" aria-hidden><span className="invisible">{SUPPLY_DEFAULT_HEADING.h1}</span></p>
          <p className="mt-1 max-w-2xl animate-pulse select-none rounded-md bg-card text-sm text-transparent sm:text-base" aria-hidden><span className="invisible">{SUPPLY_DEFAULT_HEADING.subtitle}</span></p>
        </div>
        <SupplyToolbar />
      </div>
    </div>
  );
}

/** Bandeau des conditions de la boutique (vendeur, livraison offerte, paiements), lu dans les réglages de l'API. */
async function ShopFacts() {
  const [meta, { t: tf }] = await Promise.all([getSupplyMeta(), dict()]);
  const facts = [
    tf('site.fournitures.fait_vendu_par', 'Vendu et expédié par {vendeur}', { vendeur: meta.seller.name }),
    meta.shipping.freeThresholdCents ? tf('site.fournitures.fait_livraison_offerte', 'Livraison offerte dès {montant}', { montant: formatMad(meta.shipping.freeThresholdCents) }) : null,
    [meta.paymentMethods.cod && tf('site.fournitures.fait_paiement_livraison', 'paiement à la livraison'), meta.paymentMethods.cmi && tf('site.fournitures.fait_carte_bancaire', 'carte bancaire')].filter(Boolean).join(tf('site.fournitures.fait_ou', ' ou ')) || null,
  ].filter(Boolean) as string[];
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-subtle">
      {facts.map((f) => (
        <li key={f} className="first-letter:uppercase">{f}</li>
      ))}
    </ul>
  );
}

export function ShopFactsSuspense() {
  return (
    <Suspense fallback={<div className="h-5" />}>
      <ShopFacts />
    </Suspense>
  );
}

async function CatalogResults({ searchParams }: { searchParams: SearchParams }) {
  const { t: tf } = await dict();
  const filters = pickSupplyFilters(await searchParams);
  const [meta, result] = await Promise.all([getSupplyMeta(), searchSupply(filters)]);
  const page = Number(filters.page ?? 1) || 1;
  const base = '/supply';
  return (
    <>
      {!filters.categorie && meta.categories.length > 0 && (
        <ul aria-label={tf('site.fournitures.categories', 'Catégories')} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {meta.categories.map((c) => (
            <li key={c.id} className="shrink-0">
              <Link href={{ pathname: base, query: { ...filters, categorie: c.slug, page: undefined } }} className="flex h-10 items-center rounded-full border border-line bg-card px-4 text-sm font-medium text-ink hover:border-brand hover:text-brand-ink">
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <SupplyFilters categories={meta.categories} brands={meta.brands} />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {/* La catégorie est dans le h1 et le fil d'Ariane de l'en-tête (src/app/supply/page.tsx) */}
          {!result.unavailable && (
            <>
              <StatsSearch rubrique="supply" filtres={filters} resultats={result.total} />
              <p className="text-sm text-subtle" aria-live="polite">{formatNumber(result.total)}{' '}{result.total > 1 ? tf('site.fournitures.produit_pluriel', 'produits') : tf('site.fournitures.produit', 'produit')}</p>
            </>
          )}
        </div>
        <div className="hidden shrink-0 lg:block">
          <SupplySort />
        </div>
      </div>
      {result.unavailable ? (
        <Unavailable />
      ) : result.items.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center">
          <p className="font-semibold text-ink">{tf('site.fournitures.aucun_produit_ne_correspond_a_ces', 'Aucun produit ne correspond à ces critères.')}</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-subtle">{tf('site.fournitures.retirez_un_filtre_ou_cherchez_par_marque', 'Retirez un filtre ou cherchez par marque ou par référence.')}</p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {result.items.map((p, i) => (
            <li key={p.id}>
              <SupplyProductCard product={p} priority={i < 4} />
            </li>
          ))}
        </ul>
      )}
      {result.pages > 1 && (
        <nav aria-label={tf('site.fournitures.pagination', 'Pagination')} className="flex items-center justify-between text-sm">
          {page > 1 ? <Link href={{ pathname: base, query: { ...filters, page: page - 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">{tf('site.fournitures.precedent', 'Précédent')}</Link> : <span />}
          <span className="text-subtle">{tf('site.fournitures.page', 'Page') + ' '}{page}{' ' + tf('site.fournitures.sur', 'sur') + ' '}{result.pages}</span>
          {page < result.pages ? <Link href={{ pathname: base, query: { ...filters, page: page + 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">{tf('site.fournitures.suivant', 'Suivant')}</Link> : <span />}
        </nav>
      )}
    </>
  );
}

export function CatalogSkeleton() {
  return (
    <div className="grid gap-3" aria-busy>
      <div className="h-16 animate-pulse rounded-[var(--radius)] bg-card" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-[var(--radius)] bg-card" />
        ))}
      </div>
    </div>
  );
}

export function SupplyCatalogSuspense({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CatalogResults searchParams={searchParams} />
    </Suspense>
  );
}
