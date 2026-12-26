import { dict } from '@/lib/content/dictionary';
import Link from 'next/link';
import { Suspense } from 'react';
import { Breadcrumb } from '@/components/breadcrumb';
import { formatNumber } from '@/lib/format';
import { findCategory, getEquipMeta, searchEquip, type EquipFilters } from '@/lib/equip/data';
import { CatalogFilters, CatalogSort } from './catalog-filters';
import { ProductCard } from './product-card';
import { Unavailable } from '@/components/unavailable';
import { StatsSearch } from '@/components/stats/stats-page';

/** Paramètres lus par le catalogue ; servent aussi à la règle d'indexation des pages (listSearchMetadata). */
export const KEYS = ['q', 'category', 'brand', 'condition', 'maxPrice', 'sort', 'page'] as const;
export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function pickFilters(sp: Record<string, string | string[] | undefined>): EquipFilters {
  const out: EquipFilters = {};
  for (const k of KEYS) {
    const v = sp[k];
    if (typeof v === 'string' && v) out[k] = v.slice(0, 100);
  }
  return out;
}

/** En-tête commun : titre, onglets catalogue / occasion vérifiée. */
export async function EquipHeader({ current, title, subtitle }: { current: 'catalogue' | 'occasion'; title: string; subtitle: string }) {
  const { t: tf } = await dict();
  const tabs = [
    { key: 'catalogue', href: '/equip', label: tf('site.equipement.catalogue', 'Catalogue') },
    { key: 'occasion', href: '/equip/occasion', label: tf('site.equipement.occasion_verifiee', 'Occasion vérifiée') },
  ];
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumb items={current === 'catalogue' ? [{ rubric: 'equip' }] : [{ rubric: 'equip', href: '/equip' }, { t: ['ariane.occasion', 'Occasion vérifiée'] }]} />
      <div>
        <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-subtle sm:text-base">{subtitle}</p>
      </div>
      <div role="tablist" aria-label={tf('site.equipement.type_de_materiel', 'Type de matériel')} className="flex gap-1 self-start rounded-full bg-card p-1 shadow-card">
        {tabs.map((t) => (
          <Link key={t.key} role="tab" aria-selected={current === t.key} href={t.href} className={`h-10 rounded-full px-4 text-sm font-semibold leading-10 transition-colors ${current === t.key ? 'bg-brand text-white' : 'text-subtle hover:text-ink'}`}>
            {t.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

/** Résultats du catalogue (filtres lus dans l'URL, rendu serveur pour Google). */
export async function CatalogResults({ searchParams, seller, base }: { searchParams: SearchParams; seller?: 'practitioner'; base: string }) {
  const { t: tf } = await dict();
  const filters = pickFilters(await searchParams);
  const [meta, result] = await Promise.all([getEquipMeta(), searchEquip({ ...filters, ...(seller ? { seller } : {}) })]);
  const cat = findCategory(meta, filters.category);
  const page = Number(filters.page ?? 1);
  return (
    <>
      {!filters.category && meta.categories.length > 0 && (
        <ul aria-label={tf('site.equipement.categories', 'Catégories')} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {meta.categories.map((c) => (
            <li key={c.id} className="shrink-0">
              <Link href={{ pathname: base, query: { ...filters, category: c.slug, page: undefined } }} className="flex h-10 items-center rounded-full border border-line bg-card px-4 text-sm font-medium text-ink hover:border-brand hover:text-brand-ink">
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <CatalogFilters categories={meta.categories} brands={result.brands} showCondition={!seller} />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {cat && (
            <p className="text-sm text-subtle">
              {cat.parent && <><Link href={{ pathname: base, query: { category: cat.parent.slug } }} className="hover:text-ink">{cat.parent.name}</Link> <span aria-hidden>›</span> </>}
              <strong className="text-ink">{cat.category.name}</strong>
            </p>
          )}
          {!result.unavailable && (
            <>
              <StatsSearch rubrique="equip" filtres={filters} resultats={result.total} />
              <p className="text-sm text-subtle" aria-live="polite">{formatNumber(result.total)}{' '}{result.total > 1 ? tf('site.equipement.produit_pluriel', 'produits') : tf('site.equipement.produit', 'produit')}</p>
            </>
          )}
        </div>
        <div className="hidden shrink-0 lg:block">
          <CatalogSort />
        </div>
      </div>
      {result.unavailable ? (
        <Unavailable />
      ) : result.items.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center">
          <p className="font-semibold text-ink">{tf('site.equipement.aucun_produit_ne_correspond_a_ces', 'Aucun produit ne correspond à ces critères.')}</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-subtle">{tf('site.equipement.elargissez_la_recherche_ou_ecrivez_nous', 'Élargissez la recherche, ou écrivez-nous : l’équipe Wisal trouve le matériel pour vous.')}</p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {result.items.map((p, i) => (
            <li key={p.id}>
              <ProductCard product={p} priority={i < 4} />
            </li>
          ))}
        </ul>
      )}
      {result.pages > 1 && (
        <nav aria-label={tf('site.equipement.pagination', 'Pagination')} className="flex items-center justify-between text-sm">
          {page > 1 ? <Link href={{ pathname: base, query: { ...filters, page: page - 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">{tf('site.equipement.precedent', 'Précédent')}</Link> : <span />}
          <span className="text-subtle">{tf('site.equipement.page', 'Page') + ' '}{page}{' ' + tf('site.equipement.sur', 'sur') + ' '}{result.pages}</span>
          {page < result.pages ? <Link href={{ pathname: base, query: { ...filters, page: page + 1 } }} className="rounded-xl border border-line bg-card px-4 py-2 font-semibold">{tf('site.equipement.suivant', 'Suivant')}</Link> : <span />}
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

export function CatalogSuspense(props: { searchParams: SearchParams; seller?: 'practitioner'; base: string }) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CatalogResults {...props} />
    </Suspense>
  );
}
