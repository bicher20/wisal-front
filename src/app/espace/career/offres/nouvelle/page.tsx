import type { Metadata } from 'next';
import { Suspense } from 'react';
import { NewJob } from '@/components/career/espace/recruiter';

export const metadata: Metadata = { title: 'Publier une offre' };

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <NewJob />
    </Suspense>
  );
}
