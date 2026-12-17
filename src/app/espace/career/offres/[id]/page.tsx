import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ManageJob } from '@/components/career/espace/recruiter';

export const metadata: Metadata = { title: 'Offre' };

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <ManageJob />
    </Suspense>
  );
}
