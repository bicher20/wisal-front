import type { Metadata } from 'next';
import { RubricPage } from '@/components/designbuild/rubric-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = {
  title: 'Wisal Build — travaux de cabinets dentaires au Maroc',
  description: 'Plomberie dentaire, électricité, radioprotection, climatisation : demandez des devis à des entreprises vérifiées pour les travaux de votre cabinet dentaire.',
  alternates: { canonical: '/build' },
};

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <RubricPage rubric="build" searchParams={searchParams} />;
}
