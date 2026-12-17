import type { Metadata } from 'next';
import { RubricPage } from '@/components/designbuild/rubric-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = {
  title: 'Wisal Design — architectes et designers de cabinets dentaires au Maroc',
  description: 'Trouvez un architecte ou un designer vérifié pour concevoir votre cabinet dentaire : annuaire par ville et prestation, brief gratuit, propositions transmises par l’équipe Wisal.',
  alternates: { canonical: '/design' },
};

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <RubricPage rubric="design" searchParams={searchParams} />;
}
