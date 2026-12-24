import type { Metadata } from 'next';
import { InvitationFlow } from '@/components/account/invitation';
import { AuthShell } from '@/components/auth/auth-shell';
import { dict } from '@/lib/content/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('site.invitation.titre', 'Invitation à rejoindre une structure'), robots: { index: false, follow: false }, referrer: 'no-referrer' };
}

/** Lien reçu par e-mail : rejoindre un cabinet, un laboratoire ou une autre structure. */
export default async function Page() {
  const { t } = await dict();
  return (
    <AuthShell title={t('site.invitation.titre', 'Invitation à rejoindre une structure')}>
      <InvitationFlow />
    </AuthShell>
  );
}
