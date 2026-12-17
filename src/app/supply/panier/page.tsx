import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SupplyHeader } from '@/components/supply/catalog-view';
import { Checkout } from '@/components/supply/checkout';
import { getSupplyMeta } from '@/lib/supply/data';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = { title: 'Panier et commande', robots: { index: false, follow: false } };

async function CheckoutWithMeta() {
  const meta = await getSupplyMeta();
  return <Checkout meta={meta} />;
}

export default function CartPage() {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <SupplyHeader title="Panier et commande" crumbs={[{ label: 'Panier' }]} />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
        <CheckoutWithMeta />
      </Suspense>
    </div>
  );
}
