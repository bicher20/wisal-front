import type { Metadata } from 'next';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { MyApplications } from '@/components/career/espace/my-applications';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('espace.emploi.mes_candidatures', 'Mes candidatures') };
}

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <MyApplications />
    </Suspense>
  );
}
