import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProRequestView } from '@/components/designbuild/espace/pro-requests';

export const metadata: Metadata = { title: 'Demande reçue' };

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <ProRequestView />
    </Suspense>
  );
}
