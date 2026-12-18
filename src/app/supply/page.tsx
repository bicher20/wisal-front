import type { Metadata } from 'next';
import { findSupplyCategory, FILTER_KEYS, getSupplyMeta } from '@/lib/supply/data';
import { rubricMetadata } from '@/lib/seo/rubric';
import { catalogSearchMetadata } from '@/lib/seo/search-metadata';
import { ShopFactsSuspense, SupplyCatalogSuspense, SupplyHeader, type SearchParams } from '@/components/supply/catalog-view';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
const BASE_METADATA: Metadata = {
  title: 'Consommables dentaires : commande en ligne et livraison au Maroc',
  description: 'Wisal Supply : consommables et petit matériel dentaire, prix dégressifs par quantité, livraison partout au Maroc, paiement à la livraison ou par carte.',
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
      if (!c) return null;
      const name = c.category.name;
      return {
        title: `${name} : consommables dentaires en ligne`,
        description: `${name} pour cabinet dentaire : prix dégressifs par quantité, livraison partout au Maroc, paiement à la livraison ou par carte sur Wisal Supply.`,
      };
    },
  });
}

export default function SupplyPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <SupplyHeader title="Consommables dentaires" subtitle="Hygiène, restauration, empreintes, endodontie : prix dégressifs selon la quantité, livraison partout au Maroc." />
      <ShopFactsSuspense />
      <SupplyCatalogSuspense searchParams={searchParams} />
    </div>
  );
}
