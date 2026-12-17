import type { Metadata } from 'next';
import { SupplyHeader } from '@/components/supply/catalog-view';
import { OrderLookup } from '@/components/supply/order-view';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = { title: 'Suivre une commande', robots: { index: false, follow: true } };

export default function TrackPage() {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <SupplyHeader title="Suivre une commande" subtitle="Avec le numéro reçu par email et l’adresse utilisée pour commander. Avec un compte, retrouvez toutes vos commandes dans votre espace." crumbs={[{ label: 'Suivi' }]} />
      <OrderLookup />
    </div>
  );
}
