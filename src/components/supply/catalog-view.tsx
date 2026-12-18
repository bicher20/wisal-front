import Link from 'next/link';
import { Suspense } from 'react';
import { formatNumber } from '@/lib/format';
import { getSupplyMeta, pickSupplyFilters, searchSupply } from '@/lib/supply/data';
import { formatMad } from '@/lib/supply/format';
import { SUPPLY_DEFAULT_HEADING } from '@/lib/seo/supply';
import { SupplyFilters, SupplySort } from './catalog-filters';
import { SupplyProductCard } from './product-card';
import { SupplyToolbar } from './toolbar';

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** En-tête Supply : fil d'Ariane, titre, panier. */
export function SupplyHeader({ title, subtitle, crumbs = [] }: { title: string; subtitle?: string; crumbs?: { href?: string; label: string }[] }) {
  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link>
        {[{ href: crumbs.length ? '/supply' : undefined, label: 'Fournitures' }, ...crumbs].map((c, i) => (
          <span key={i}>
            {' '}
            <span aria-hidden>/</span> {c.href ? <Link href={c.href} className="hover:text-ink">{c.label}</Link> : <span className="text-subtle">{c.label}</span>}
          </span>
        ))}
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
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
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span> <span className="text-subtle">Fournitures</span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div aria-hidden>
          <p className="w-fit animate-pulse select-none rounded-lg bg-card text-2xl font-bold text-transparent sm:text-3xl">{SUPPLY_DEFAULT_HEADING.h1}</p>
          <p className="mt-1 max-w-2xl animate-pulse select-none rounded-md bg-card text-sm text-transparent sm:text-base">{SUPPLY_DEFAULT_HEADING.subtitle}</p>
        </div>
        <SupplyToolbar />
      </div>
    </div>
  );
}

/** Bandeau des conditions de la boutique (vendeur, livraison offerte, paiements), lu dans les réglages de l'API. */
async function ShopFacts() {
  const meta = await getSupplyMeta();
  const facts = [
    `Vendu et expédié par ${meta.seller.name}`,
    meta.shipping.freeThresholdCents ? `Livraison offerte dès ${formatMad(meta.shipping.freeThresholdCents)}` : null,
    [meta.paymentMethods.cod && 'paiement à la livraison', meta.paymentMethods.cmi && 'carte bancaire'].filter(Boolean).join(' ou ') || null,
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
  const filters = pickSupplyFilters(await searchParams);
  const [meta, result] = await Promise.all([getSupplyMeta(), searchSupply(filters)]);
  const page = Number(filters.page ?? 1) || 1;
  const base = '/supply';
  return (
    <>
      {!filters.categorie && meta.categories.length > 0 && (
        <ul aria-label="Catégories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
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
          <p className="text-sm text-subtle" aria-live="polite">{formatNumber(result.total)} produit{result.total > 1 ? 's' : ''}</p>
        </div>
        <SupplySort />
      </div>
      {result.items.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center">
          <p className="font-semibold text-ink">Aucun produit ne correspond à ces critères.</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-subtle">Retirez un filtre ou cherchez par marque ou par référence.</p>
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
        <nav aria-label="Pagination" className="flex items-center justify-between text-sm">
          {page > 1 ? <Link href={{ pathname: base, query: { ...filters, page: page - 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">Précédent</Link> : <span />}
          <span className="text-subtle">Page {page} sur {result.pages}</span>
          {page < result.pages ? <Link href={{ pathname: base, query: { ...filters, page: page + 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">Suivant</Link> : <span />}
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
