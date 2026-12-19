import type { Metadata } from 'next';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { MyProjects } from '@/components/designbuild/espace/my-projects';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('espace.projets.mes_projets_de_cabinet', 'Mes projets de cabinet') };
}

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <MyProjects />
    </Suspense>
  );
}
