import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProfileEditor } from '@/components/career/espace/profile-editor';

export const metadata: Metadata = { title: 'Profil candidat' };

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <ProfileEditor />
    </Suspense>
  );
}
