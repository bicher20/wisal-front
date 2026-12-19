import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import { SupplyHeader } from '@/components/supply/catalog-view';
import { OrderLookup } from '@/components/supply/order-view';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('site.fournitures.suivre_une_commande', 'Suivre une commande'), robots: { index: false, follow: true } };
}

export default async function TrackPage() {
  const { t: tf } = await dict();
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <SupplyHeader title={tf('site.fournitures.suivre_une_commande', 'Suivre une commande')} subtitle={tf('site.fournitures.avec_le_numero_recu_par_email_et_l', 'Avec le numéro reçu par email et l’adresse utilisée pour commander. Avec un compte, retrouvez toutes vos commandes dans votre espace.')} crumbs={[{ label: tf('site.fournitures.suivi', 'Suivi') }]} />
      <OrderLookup />
    </div>
  );
}
