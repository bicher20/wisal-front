import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginFlow } from '@/components/auth/login-flow';

export const metadata: Metadata = { title: 'Se connecter', robots: { index: false, follow: true }, alternates: { canonical: '/connexion' } };

export default function Page() {
  return (
    <AuthShell title="Se connecter" subtitle="Bon retour sur Wisal.">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-[var(--radius)] bg-card" />}>
        <LoginFlow />
      </Suspense>
    </AuthShell>
  );
}
