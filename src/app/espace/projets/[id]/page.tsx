import type { Metadata } from 'next';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { MyProjectDetail } from '@/components/designbuild/espace/my-projects';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('espace.projets.projet', 'Projet') };
}

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <MyProjectDetail />
    </Suspense>
  );
}
