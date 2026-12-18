import type { Metadata } from 'next';
import { CatalogSuspense, EquipHeader, type SearchParams } from '@/components/equip/catalog-view';
import { rubricMetadata } from '@/lib/seo/rubric';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
const BASE_METADATA: Metadata = {
  title: 'Matériel dentaire : fauteuils, autoclaves, radiologie, scanners',
  description: 'Catalogue Wisal Equip : équipement dentaire neuf, de démonstration et reconditionné, avec devis, installation, formation et financement partout au Maroc.',
  alternates: { canonical: '/equip' },
};

export function generateMetadata() {
  return rubricMetadata('equip', BASE_METADATA);
}

export default function EquipPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <EquipHeader current="catalogue" title="Équipement dentaire" subtitle="Fauteuils, stérilisation, radiologie, numérique : comparez, demandez un devis ou une démonstration. Livraison, installation et formation organisées par l’équipe Wisal." />
      <CatalogSuspense searchParams={searchParams} base="/equip" />
    </div>
  );
}
