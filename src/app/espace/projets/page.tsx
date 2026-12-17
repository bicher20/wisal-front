import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MyProjects } from '@/components/designbuild/espace/my-projects';

export const metadata: Metadata = { title: 'Mes projets de cabinet' };

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <MyProjects />
    </Suspense>
  );
}
