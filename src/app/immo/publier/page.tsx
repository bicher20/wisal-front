import type { Metadata } from 'next';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { PublishPage } from './publish-page';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return {
  title: t('site.immo.publier_une_annonce_immobiliere', 'Publier une annonce immobilière'),
  description: t('site.immo.publiez_gratuitement_votre_local_plateau', 'Publiez gratuitement votre local, plateau médical ou cabinet dentaire sur Wisal.'),
  robots: { index: false, follow: true },
  alternates: { canonical: '/immo/publier' },
};
}

export default function Page() {
  return (
    <Suspense fallback={<div className="mx-auto h-[70vh] max-w-[960px] animate-pulse px-4 py-8" aria-busy />}>
      <PublishPage />
    </Suspense>
  );
}
