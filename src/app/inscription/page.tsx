import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';
import { RegisterFlow } from '@/components/auth/register-flow';
import { SessionOuverte } from '@/components/auth/session-ouverte';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('site.compte.creer_un_compte', 'Créer un compte'), robots: { index: false, follow: true }, alternates: { canonical: '/inscription' } };
}

export default async function Page() {
  const { t: tf } = await dict();
  return (
    <AuthShell title={tf('site.compte.creer_un_compte', 'Créer un compte')} subtitle={tf('site.compte.inscription_gratuite', 'Créer un compte est gratuit. Deux minutes suffisent.')}>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-[var(--radius)] bg-card" />}>
        <SessionOuverte>
          <RegisterFlow />
        </SessionOuverte>
      </Suspense>
    </AuthShell>
  );
}
