import type { Metadata } from 'next';
import { ShopFactsSuspense, SupplyCatalogSuspense, SupplyHeader, type SearchParams } from '@/components/supply/catalog-view';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = {
  title: 'Consommables dentaires : commande en ligne et livraison au Maroc',
  description: 'Wisal Supply : consommables et petit matériel dentaire, prix dégressifs par quantité, livraison partout au Maroc, paiement à la livraison ou par carte.',
  alternates: { canonical: '/supply' },
};

export default function SupplyPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <SupplyHeader title="Consommables dentaires" subtitle="Hygiène, restauration, empreintes, endodontie : prix dégressifs selon la quantité, livraison partout au Maroc." />
      <ShopFactsSuspense />
      <SupplyCatalogSuspense searchParams={searchParams} />
    </div>
  );
}
