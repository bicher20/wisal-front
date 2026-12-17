import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CareerHub } from '@/components/career/espace/hub';

export const metadata: Metadata = { title: 'Emploi' };

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <CareerHub />
    </Suspense>
  );
}
