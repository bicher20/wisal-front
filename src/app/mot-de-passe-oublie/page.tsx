import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';
import { ForgotFlow } from '@/components/auth/forgot-flow';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('site.compte.mot_de_passe_oublie', 'Mot de passe oublié'), robots: { index: false, follow: true }, alternates: { canonical: '/mot-de-passe-oublie' } };
}

export default async function Page() {
  const { t: tf } = await dict();
  return (
    <AuthShell title={tf('site.compte.mot_de_passe_oublie', 'Mot de passe oublié')} subtitle={tf('site.compte.nous_vous_envoyons_un_code_pour_en', 'Nous vous envoyons un code pour en choisir un nouveau.')}>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-[var(--radius)] bg-card" />}>
        <ForgotFlow />
      </Suspense>
    </AuthShell>
  );
}
