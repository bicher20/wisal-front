import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PaymentResult } from '@/components/supply/payment-result';

export const metadata: Metadata = { title: 'Paiement non abouti', robots: { index: false, follow: false } };

/** Retour du CMI : le statut est lu dans l'API, jamais dans l'adresse de retour. */
export default function Page() {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">Résultat du paiement</h1>
      <Suspense fallback={<div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
        <PaymentResult />
      </Suspense>
    </div>
  );
}
