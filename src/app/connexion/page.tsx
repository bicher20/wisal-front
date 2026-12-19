import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginFlow } from '@/components/auth/login-flow';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('site.compte.se_connecter', 'Se connecter'), robots: { index: false, follow: true }, alternates: { canonical: '/connexion' } };
}

/**
 * parcours-18 (LCP mobile 3,5 s) : le formulaire dépend des paramètres d'URL (suite, email, methode). Lus ici côté
 * serveur, ils rendent la zone dynamique : le formulaire arrive dans le HTML (streaming) au lieu d'attendre le
 * JavaScript du navigateur, et le texte affiché le plus grand est peint tout de suite.
 */
async function LoginForm({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await searchParams;
  return <LoginFlow />;
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { t: tf } = await dict();
  return (
    <AuthShell title={tf('site.compte.se_connecter', 'Se connecter')} subtitle={tf('site.compte.bon_retour_sur_wisal', 'Bon retour sur Wisal.')}>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-[var(--radius)] bg-card" />}>
        <LoginForm searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
