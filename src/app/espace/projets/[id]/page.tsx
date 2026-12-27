import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageProjet } from '@/components/cabinet/page-projet';
import { dict } from '@/lib/content/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('projet.meta.projet', 'Projet de cabinet') };
}

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-page" />}>
      <PageProjet />
    </Suspense>
  );
}
