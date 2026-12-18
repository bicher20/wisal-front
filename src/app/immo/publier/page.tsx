import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PublishPage } from './publish-page';

export const metadata: Metadata = {
  title: 'Publier une annonce immobilière',
  description: 'Publiez gratuitement votre local, plateau médical ou cabinet dentaire sur Wisal.',
  robots: { index: false, follow: true },
  alternates: { canonical: '/immo/publier' },
};

export default function Page() {
  return (
    <Suspense fallback={<div className="mx-auto h-[70vh] max-w-[960px] animate-pulse px-4 py-8" aria-busy />}>
      <PublishPage />
    </Suspense>
  );
}
