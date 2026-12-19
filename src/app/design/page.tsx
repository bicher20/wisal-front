import type { Metadata } from 'next';
import { RubricPage } from '@/components/designbuild/rubric-page';
import { rubricMetadata } from '@/lib/seo/rubric';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
// @dictionnaire seo.rubrics
const BASE_METADATA: Metadata = {
  title: 'Aménagement de cabinet dentaire : architectes au Maroc',
  description: 'Architectes et designers vérifiés pour concevoir votre cabinet dentaire : annuaire par ville et prestation, brief gratuit, propositions relayées par Wisal.',
  alternates: { canonical: '/design' },
};

export function generateMetadata() {
  return rubricMetadata('design', BASE_METADATA);
}

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <RubricPage rubric="design" searchParams={searchParams} />;
}
