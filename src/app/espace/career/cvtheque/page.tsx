import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CvTheque } from '@/components/career/espace/cvtheque';

export const metadata: Metadata = { title: 'CVthèque' };

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <CvTheque />
    </Suspense>
  );
}
