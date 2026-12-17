import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SupplyHeader } from '@/components/supply/catalog-view';
import { OrderView } from '@/components/supply/order-view';

export const metadata: Metadata = { title: 'Suivi de commande', robots: { index: false, follow: false } };

type Props = { params: Promise<{ code: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function View({ params, searchParams }: Props) {
  const [{ code }, sp] = await Promise.all([params, searchParams]);
  const c = decodeURIComponent(code).toUpperCase().slice(0, 20);
  return <OrderView code={c} justPlaced={sp.confirmee === '1'} />;
}

/** Commande Supply : accessible à son titulaire connecté ou avec l'email de la commande. */
export default function OrderPage(props: Props) {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <SupplyHeader title="Suivi de commande" crumbs={[{ label: 'Commande' }]} />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
        <View {...props} />
      </Suspense>
    </div>
  );
}
