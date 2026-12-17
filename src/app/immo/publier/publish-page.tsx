'use client';

import { useSearchParams } from 'next/navigation';
import { PublishWizard } from '@/components/publish/publish-wizard';

/** ?annonce=<slug> : modification d'une annonce existante, sinon nouvelle annonce. */
export function PublishPage() {
  const slug = useSearchParams().get('annonce');
  const safe = slug && /^[a-z0-9-]{3,120}$/.test(slug) ? slug : null;
  return <PublishWizard key={safe ?? 'nouvelle'} editSlug={safe} />;
}
