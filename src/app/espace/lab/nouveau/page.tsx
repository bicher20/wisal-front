import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageTitle } from '@/components/account/account-shell';
import { OrderForm } from '@/components/lab/order-form';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('espace.labo.nouveau_bon_de_travail', 'Nouveau bon de travail') };
}

export default async function NewOrderPage() {
  const { t: tf } = await dict();
  return (
    <>
      <Link href="/espace/lab" className="mb-2 inline-block text-sm font-semibold text-subtle hover:text-ink">{tf('espace.labo.mes_bons_de_travail', '← Mes bons de travail')}</Link>
      <PageTitle title={tf('espace.labo.nouveau_bon_de_travail', 'Nouveau bon de travail')} subtitle={tf('espace.labo.le_laboratoire_recoit_votre_demande_et', 'Le laboratoire reçoit votre demande et vous tient informé à chaque étape.')} />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
        <OrderForm />
      </Suspense>
    </>
  );
}
