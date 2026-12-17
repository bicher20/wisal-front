import type { Metadata } from 'next';
import { CatalogSuspense, EquipHeader, type SearchParams } from '@/components/equip/catalog-view';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = {
  title: 'Matériel dentaire : fauteuils, autoclaves, radiologie, scanners',
  description: 'Catalogue Wisal Equip : équipement dentaire neuf, de démonstration et reconditionné, avec devis, installation, formation et financement partout au Maroc.',
  alternates: { canonical: '/equip' },
};

export default function EquipPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <EquipHeader current="catalogue" title="Équipement dentaire" subtitle="Fauteuils, stérilisation, radiologie, numérique : comparez, demandez un devis ou une démonstration. Livraison, installation et formation organisées par l’équipe Wisal." />
      <CatalogSuspense searchParams={searchParams} base="/equip" />
    </div>
  );
}
