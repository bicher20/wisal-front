import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { FrLocale } from '@/components/finance/locale';
import { FinanceRequestFlow } from '@/components/finance/request-flow';
import { getFinanceMeta } from '@/lib/finance/data';
import { Breadcrumb } from '@/components/breadcrumb';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return {
  title: t('site.financement.demande_de_financement', 'Demande de financement'),
  description: t('site.financement.deposez_votre_demande_de_credit_ou_de', 'Déposez votre demande de crédit ou de leasing pour votre cabinet dentaire : un conseiller Wisal étudie votre dossier gratuitement.'),
  alternates: { canonical: '/finance/demande' },
  robots: { index: false, follow: true },
};
}

export default async function Page() {
  const { t: tf } = await dict();
  return (
    <div className="mx-auto max-w-[1000px] px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ rubric: 'finance', href: '/finance' }, { t: ['ariane.demande', 'Demande'] }]} />
      <h1 className="mt-4 text-2xl font-bold text-brand-ink sm:text-3xl">{tf('site.financement.demande_de_financement', 'Demande de financement')}</h1>
      <p className="mt-2 text-subtle">{tf('site.financement.gratuit_et_sans_engagement_un_conseiller', 'Gratuit et sans engagement. Un conseiller Wisal vous rappelle sous 2 heures ouvrées.')}</p>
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
