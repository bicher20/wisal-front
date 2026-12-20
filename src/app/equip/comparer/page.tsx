import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CompareView } from '@/components/equip/compare-view';
import { Breadcrumb } from '@/components/breadcrumb';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return {
  title: t('site.equipement.comparer_du_materiel_dentaire', 'Comparer du matériel dentaire'),
  description: t('site.equipement.comparez_jusqu_a_4_equipements_dentaires', 'Comparez jusqu’à 4 équipements dentaires d’une même catégorie et demandez un devis groupé.'),
  robots: { index: false, follow: true },
};
}

export default async function ComparePage() {
  const { t: tf } = await dict();
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ rubric: 'equip', href: '/equip' }, { t: ['ariane.comparer', 'Comparer'] }]} />
      <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{tf('site.equipement.comparer', 'Comparer')}</h1>
      <CompareView />
    </div>
  );
}
