import type { Metadata } from 'next';
import { dict } from '@/lib/content/dictionary';
import { Suspense } from 'react';
import { ProfileEditor } from '@/components/career/espace/profile-editor';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('espace.emploi.profil_candidat', 'Profil candidat') };
}

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <ProfileEditor />
    </Suspense>
  );
}
