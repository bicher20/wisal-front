import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageTitle } from '@/components/account/account-shell';
import { OrderForm } from '@/components/lab/order-form';

export const metadata: Metadata = { title: 'Nouveau bon de travail' };

export default function NewOrderPage() {
  return (
    <>
      <Link href="/espace/lab" className="mb-2 inline-block text-sm font-semibold text-subtle hover:text-ink">← Mes bons de travail</Link>
      <PageTitle title="Nouveau bon de travail" subtitle="Le laboratoire reçoit votre demande et vous tient informé à chaque étape." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
        <OrderForm />
      </Suspense>
    </>
  );
}
