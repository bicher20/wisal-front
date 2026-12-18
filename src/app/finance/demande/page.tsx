import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { FrLocale } from '@/components/finance/locale';
import { FinanceRequestFlow } from '@/components/finance/request-flow';
import { getFinanceMeta } from '@/lib/finance/data';

export const metadata: Metadata = {
  title: 'Demande de financement',
  description: 'Déposez votre demande de crédit ou de leasing pour votre cabinet dentaire : un conseiller Wisal étudie votre dossier gratuitement.',
  alternates: { canonical: '/finance/demande' },
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <div className="mx-auto max-w-[1000px] px-4 py-6 sm:px-6 lg:px-8">
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span>{' '}
        <Link href="/finance" className="hover:text-ink">Financement</Link> <span aria-hidden>/</span> <span className="text-subtle">Demande</span>
      </nav>
      <h1 className="mt-4 text-2xl font-bold text-ink sm:text-3xl">Demande de financement</h1>
      <p className="mt-2 text-subtle">Gratuit et sans engagement. Un conseiller Wisal vous rappelle sous 2 heures ouvrées.</p>
      <div className="mt-6">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
          <Flow />
        </Suspense>
      </div>
    </div>
  );
}

async function Flow() {
  const meta = await getFinanceMeta();
  return (
    <FrLocale>
      <FinanceRequestFlow meta={meta} />
    </FrLocale>
  );
}
