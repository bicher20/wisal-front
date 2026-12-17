import { Suspense } from 'react';
import { legalMetadata, LegalPageView } from '@/components/legal/legal-page';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export function generateMetadata() {
  return legalMetadata('confidentialite', 'fr');
}

export default function Page() {
  return (
    <Suspense fallback={<div className="mx-auto h-[60vh] max-w-[820px] animate-pulse px-4 py-8" />}>
      <LegalPageView slug="confidentialite" locale="fr" />
    </Suspense>
  );
}
