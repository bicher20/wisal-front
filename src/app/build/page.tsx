import type { Metadata } from 'next';
import { RubricPage } from '@/components/designbuild/rubric-page';
import { rubricMetadata } from '@/lib/seo/rubric';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
// @dictionnaire seo.rubrics
const BASE_METADATA: Metadata = {
  title: 'Travaux de cabinet dentaire : entreprises vérifiées au Maroc',
  description: 'Plomberie dentaire, électricité, radioprotection, climatisation : demandez des devis à des entreprises vérifiées pour les travaux de votre cabinet dentaire.',
  alternates: { canonical: '/build' },
};

export function generateMetadata() {
  return rubricMetadata('build', BASE_METADATA);
}

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <RubricPage rubric="build" searchParams={searchParams} />;
}
