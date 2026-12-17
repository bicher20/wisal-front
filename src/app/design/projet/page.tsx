import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequestPage, RequestShell } from '@/components/designbuild/request-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = {
  title: 'Décrire mon projet de cabinet dentaire',
  description: 'Trouvez un architecte ou un designer vérifié pour concevoir votre cabinet dentaire : annuaire par ville et prestation, brief gratuit, propositions transmises par l’équipe Wisal.',
  alternates: { canonical: '/design/projet' },
};

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <RequestShell rubric="design">
      <Suspense fallback={<div className="h-[640px] animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
        <RequestPage rubric="design" searchParams={searchParams} />
      </Suspense>
    </RequestShell>
  );
}
