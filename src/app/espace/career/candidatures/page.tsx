import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MyApplications } from '@/components/career/espace/my-applications';

export const metadata: Metadata = { title: 'Mes candidatures' };

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <MyApplications />
    </Suspense>
  );
}
