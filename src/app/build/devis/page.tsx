import type { Metadata } from 'next';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { RequestPage, RequestShell } from '@/components/designbuild/request-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return {
  title: t('site.projets.demander_des_devis_de_travaux_pour_mon', 'Demander des devis de travaux pour mon cabinet'),
  description: t('site.projets.plomberie_dentaire_electricite', 'Plomberie dentaire, électricité, radioprotection, climatisation : demandez des devis à des entreprises vérifiées pour les travaux de votre cabinet dentaire.'),
  alternates: { canonical: '/build/devis' },
};
}

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <RequestShell rubric="build">
      <Suspense fallback={<div className="h-[640px] animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
        <RequestPage rubric="build" searchParams={searchParams} />
      </Suspense>
    </RequestShell>
  );
}
