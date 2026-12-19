import type { Metadata } from 'next';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { DataRoomView } from '@/components/transfer/data-room';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('site.cession.dossier_de_cession', 'Dossier de cession'), robots: { index: false, follow: false } };
}

export default function Page() {
  return (
    <div className="mx-auto max-w-[900px] px-4 py-8 sm:px-6">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />}>
        <DataRoomView />
      </Suspense>
    </div>
  );
}
