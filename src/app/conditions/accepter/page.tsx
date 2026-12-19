import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';
import { TermsAcceptance } from '@/components/auth/terms-acceptance';
import { dict } from '@/lib/content/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('site.compte.conditions_d_utilisation', 'Conditions d’utilisation'), robots: { index: false, follow: false } };
}

/**
 * #59 : acceptation des conditions d'utilisation et de la politique de confidentialité par un compte créé par
 * l'équipe Wisal (première connexion, mot de passe ou Google) ou après une nouvelle version réglée dans l'admin.
 */
export default async function Page() {
  const { t } = await dict();
  return (
    <AuthShell title={t('cgu.titre', 'Conditions d’utilisation')}>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-[var(--radius)] bg-card" />}>
        <TermsAcceptance />
      </Suspense>
    </AuthShell>
  );
}
