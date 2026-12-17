import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProRequests } from '@/components/designbuild/espace/pro-requests';

export const metadata: Metadata = { title: 'Demandes reçues' };

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <ProRequests />
    </Suspense>
  );
}
