import type { Metadata } from 'next';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { CareerHub } from '@/components/career/espace/hub';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('espace.emploi.emploi', 'Emploi') };
}

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <CareerHub />
    </Suspense>
  );
}
