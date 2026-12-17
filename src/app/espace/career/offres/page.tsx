import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MyJobs } from '@/components/career/espace/recruiter';

export const metadata: Metadata = { title: 'Mes offres' };

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <MyJobs />
    </Suspense>
  );
}
