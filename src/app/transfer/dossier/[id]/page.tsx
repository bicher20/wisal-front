import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DataRoomView } from '@/components/transfer/data-room';

export const metadata: Metadata = { title: 'Dossier de cession', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <div className="mx-auto max-w-[900px] px-4 py-8 sm:px-6">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
        <DataRoomView />
      </Suspense>
    </div>
  );
}
