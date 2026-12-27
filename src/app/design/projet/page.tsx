import type { Metadata } from 'next';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { RequestPage, RequestShell } from '@/components/designbuild/request-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return {
  title: t('site.projets.decrire_mon_projet_de_cabinet_dentaire', 'Décrire mon projet de cabinet dentaire'),
  description: t('site.projets.decrivez_votre_projet_de_cabinet', 'Décrivez votre projet de cabinet dentaire (ville, budget, délai) : l’équipe Wisal le présente aux professionnels adaptés, sans vos coordonnées. Vous choisissez qui vous contacte. Gratuit.'),
  alternates: { canonical: '/design/projet' },
};
}

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <RequestShell rubric="design">
      <Suspense fallback={<div className="h-[640px] animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
        <RequestPage rubric="design" searchParams={searchParams} />
      </Suspense>
    </RequestShell>
  );
}
