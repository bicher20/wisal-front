import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountShell } from '@/components/account/account-shell';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: { default: t('espace.meta.titre', 'Mon espace'), template: t('espace.meta.gabarit', '{page} — Mon espace Wisal', { page: '%s' }) }, robots: { index: false, follow: false } };
}

// L'espace lit l'URL (menu actif) et la session : il est rendu dans le navigateur, derrière un squelette instantané.
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="mx-auto h-[60vh] max-w-[1200px] animate-pulse px-4 py-8" aria-busy />}>
      <AccountShell>{children}</AccountShell>
    </Suspense>
  );
}
