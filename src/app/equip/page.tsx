import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import { CatalogSuspense, EquipHeader, KEYS, type SearchParams } from '@/components/equip/catalog-view';
import { rubricMetadata } from '@/lib/seo/rubric';
import { listSearchMetadata } from '@/lib/seo/search-metadata';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
// @dictionnaire seo.rubrics
const BASE_METADATA: Metadata = {
  title: 'Matériel dentaire : fauteuils, autoclaves, radiologie, scanners',
  description: 'Catalogue d’équipement dentaire neuf, de démonstration et reconditionné, avec devis, installation, formation et financement partout au Maroc.',
  alternates: { canonical: '/equip' },
};

/** Même règle que les autres listes : pagination seule en canonical propre, tri et recherche en noindex (A05-7). */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  return listSearchMetadata('/equip', await searchParams, KEYS, await rubricMetadata('equip', BASE_METADATA));
}

export default async function EquipPage({ searchParams }: { searchParams: SearchParams }) {
  const { t: tf } = await dict();
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <EquipHeader current="catalogue" title={tf('site.equipement.equipement_dentaire', 'Équipement dentaire')} subtitle={tf('site.equipement.fauteuils_sterilisation_radiologie', 'Fauteuils, stérilisation, radiologie, numérique : comparez, demandez un devis ou une démonstration. Livraison, installation et formation organisées par l’équipe Wisal.')} />
      <CatalogSuspense searchParams={searchParams} base="/equip" />
    </div>
  );
}
