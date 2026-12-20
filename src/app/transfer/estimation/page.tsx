import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ValuationForm } from '@/components/transfer/valuation-form';
import { Breadcrumb } from '@/components/breadcrumb';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return {
  title: t('site.cession.estimer_la_valeur_d_un_cabinet_dentaire', 'Estimer la valeur d’un cabinet dentaire'),
  description: t('site.cession.estimation_indicative_et_gratuite_de_la', 'Estimation indicative et gratuite de la valeur d’un cabinet dentaire au Maroc, à partir du chiffre d’affaires, du nombre de fauteuils et de l’ancienneté.'),
  alternates: { canonical: '/transfer/estimation' },
};
}

export default async function Page() {
  const { t: tf } = await dict();
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb className="mb-4 text-sm text-subtle-2" items={[{ rubric: 'transfer', href: '/transfer' }, { t: ['ariane.estimation', 'Estimation'] }]} />
      <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{tf('site.cession.estimer_la_valeur_d_un_cabinet', 'Estimer la valeur d’un cabinet')}</h1>
      <p className="mb-6 mt-1 max-w-2xl text-subtle">{tf('site.cession.une_premiere_fourchette_en_une_minute', 'Une première fourchette en une minute, sans inscription. Pour une évaluation précise, l’équipe Wisal vous met en relation avec un expert.')}</p>
      <ValuationForm />
    </div>
  );
}
