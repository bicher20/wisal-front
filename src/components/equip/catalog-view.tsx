import Link from 'next/link';
import { Suspense } from 'react';
import { formatNumber } from '@/lib/format';
import { findCategory, getEquipMeta, searchEquip, type EquipFilters } from '@/lib/equip/data';
import { CatalogFilters, CatalogSort } from './catalog-filters';
import { ProductCard } from './product-card';

const KEYS = ['q', 'category', 'brand', 'condition', 'maxPrice', 'sort', 'page'] as const;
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
export function EquipHeader({ current, title, subtitle }: { current: 'catalogue' | 'occasion'; title: string; subtitle: string }) {
  const tabs = [
    { key: 'catalogue', href: '/equip', label: 'Catalogue' },
    { key: 'occasion', href: '/equip/occasion', label: 'Occasion vérifiée' },
  ];
  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span>{' '}
        {current === 'catalogue' ? <span className="text-subtle">Équipement</span> : <><Link href="/equip" className="hover:text-ink">Équipement</Link> <span aria-hidden>/</span> <span className="text-subtle">Occasion vérifiée</span></>}
      </nav>
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-subtle sm:text-base">{subtitle}</p>
      </div>
      <div role="tablist" aria-label="Type de matériel" className="flex gap-1 self-start rounded-full bg-card p-1 shadow-card">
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
  const filters = pickFilters(await searchParams);
  const [meta, result] = await Promise.all([getEquipMeta(), searchEquip({ ...filters, ...(seller ? { seller } : {}) })]);
  const cat = findCategory(meta, filters.category);
  const page = Number(filters.page ?? 1);
  return (
    <>
      {!filters.category && meta.categories.length > 0 && (
        <ul aria-label="Catégories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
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
          <p className="text-sm text-subtle" aria-live="polite">{formatNumber(result.total)} produit{result.total > 1 ? 's' : ''}</p>
        </div>
        <CatalogSort />
      </div>
      {result.items.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center">
          <p className="font-semibold text-ink">Aucun produit ne correspond à ces critères.</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-subtle">Élargissez la recherche, ou écrivez-nous : l’équipe Wisal trouve le matériel pour vous.</p>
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

export function CatalogSuspense(props: { searchParams: SearchParams; seller?: 'practitioner'; base: string }) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CatalogResults {...props} />
    </Suspense>
  );
}
