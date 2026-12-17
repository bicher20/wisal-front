import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';
import { ForgotFlow } from '@/components/auth/forgot-flow';

export const metadata: Metadata = { title: 'Mot de passe oublié', robots: { index: false, follow: true }, alternates: { canonical: '/mot-de-passe-oublie' } };

export default function Page() {
  return (
    <AuthShell title="Mot de passe oublié" subtitle="Nous vous envoyons un code pour en choisir un nouveau.">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-[var(--radius)] bg-card" />}>
        <ForgotFlow />
      </Suspense>
    </AuthShell>
  );
}
