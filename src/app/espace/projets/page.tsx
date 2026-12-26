import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ListeProjets } from '@/components/cabinet/liste-projets';
import { dict } from '@/lib/content/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('projet.liste.titre', 'Mes projets de cabinet') };
}

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-page" />}>
      <ListeProjets />
    </Suspense>
  );
}
