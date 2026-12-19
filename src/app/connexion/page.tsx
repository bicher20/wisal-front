import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginFlow } from '@/components/auth/login-flow';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('site.compte.se_connecter', 'Se connecter'), robots: { index: false, follow: true }, alternates: { canonical: '/connexion' } };
}

export default async function Page() {
  const { t: tf } = await dict();
  return (
    <AuthShell title={tf('site.compte.se_connecter', 'Se connecter')} subtitle={tf('site.compte.bon_retour_sur_wisal', 'Bon retour sur Wisal.')}>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-[var(--radius)] bg-card" />}>
        <LoginFlow />
      </Suspense>
    </AuthShell>
  );
}
