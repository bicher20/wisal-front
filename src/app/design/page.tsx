import type { Metadata } from 'next';
import { RubricPage } from '@/components/designbuild/rubric-page';
import { rubricMetadata } from '@/lib/seo/rubric';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
const BASE_METADATA: Metadata = {
  title: 'Wisal Design — architectes et designers de cabinets dentaires au Maroc',
  description: 'Trouvez un architecte ou un designer vérifié pour concevoir votre cabinet dentaire : annuaire par ville et prestation, brief gratuit, propositions transmises par l’équipe Wisal.',
  alternates: { canonical: '/design' },
};

export function generateMetadata() {
  return rubricMetadata('design', BASE_METADATA);
}

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <RubricPage rubric="design" searchParams={searchParams} />;
}
