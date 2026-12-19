import type { Metadata } from 'next';
import { Suspense } from 'react';
import { findSupplyCategory, FILTER_KEYS, getSupplyMeta } from '@/lib/supply/data';
import { breadcrumbLd, JsonLd } from '@/lib/seo/jsonld';
import { rubricMetadata } from '@/lib/seo/rubric';
import { catalogSearchMetadata } from '@/lib/seo/search-metadata';
import { SUPPLY_DEFAULT_HEADING, supplyCategorySeo } from '@/lib/seo/supply';
import { ShopFactsSuspense, SupplyCatalogSuspense, SupplyHeader, SupplyHeaderSkeleton, type SearchParams } from '@/components/supply/catalog-view';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
// @dictionnaire seo.rubrics
const BASE_METADATA: Metadata = {
  title: 'Consommables dentaires : commande en ligne et livraison au Maroc',
  description: 'Consommables et petit matériel dentaire : prix dégressifs par quantité, livraison partout au Maroc, paiement à la livraison ou par carte.',
  alternates: { canonical: '/supply' },
};

/**
 * SEO de rubrique (admin) ; une catégorie seule est une page de base indexable (/supply?categorie=gants) ;
 * marque, prix, stock, promo → canonical vers la catégorie ou /supply ; tri et recherche libre en noindex.
 */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const [sp, meta, base] = await Promise.all([searchParams, getSupplyMeta(), rubricMetadata('supply', BASE_METADATA)]);
  return catalogSearchMetadata('/supply', sp, FILTER_KEYS, base, {
    key: 'categorie',
    resolve: (slug) => {
      const c = findSupplyCategory(meta, slug);
      return c ? supplyCategorySeo(c.category, c.parent) : null;
    },
  });
}

export default function SupplyPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <Suspense fallback={<SupplyHeaderSkeleton />}>
        <CatalogHeader searchParams={searchParams} />
      </Suspense>
      <ShopFactsSuspense />
      <SupplyCatalogSuspense searchParams={searchParams} />
    </div>
  );
}

/** En-tête selon la catégorie (h1, sous-titre, fil d'Ariane visible et JSON-LD) ; catalogue complet sinon. */
async function CatalogHeader({ searchParams }: { searchParams: SearchParams }) {
  const [sp, meta] = await Promise.all([searchParams, getSupplyMeta()]);
  const slug = typeof sp.categorie === 'string' ? sp.categorie : undefined;
  const c = findSupplyCategory(meta, slug);
  if (!c) return <SupplyHeader title={SUPPLY_DEFAULT_HEADING.h1} subtitle={SUPPLY_DEFAULT_HEADING.subtitle} />;
  const seo = supplyCategorySeo(c.category, c.parent);
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: 'Accueil', path: '/' }, { name: 'Fournitures', path: '/supply' }, ...seo.crumbs])} />
      <SupplyHeader title={seo.h1} subtitle={seo.subtitle} crumbs={seo.crumbs.map((x, i) => ({ label: x.name, href: i < seo.crumbs.length - 1 ? x.path : undefined }))} />
    </>
  );
}
