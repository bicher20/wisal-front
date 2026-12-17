import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';
import { RegisterFlow } from '@/components/auth/register-flow';

export const metadata: Metadata = { title: 'Créer un compte', robots: { index: false, follow: true }, alternates: { canonical: '/inscription' } };

export default function Page() {
  return (
    <AuthShell title="Créer un compte" subtitle="Gratuit pour les praticiens. Deux minutes suffisent.">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-[var(--radius)] bg-card" />}>
        <RegisterFlow />
      </Suspense>
    </AuthShell>
  );
}
