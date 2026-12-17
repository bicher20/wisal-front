import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountShell } from '@/components/account/account-shell';

export const metadata: Metadata = { title: { default: 'Mon espace', template: '%s — Mon espace Wisal' }, robots: { index: false, follow: false } };

// L'espace lit l'URL (menu actif) et la session : il est rendu dans le navigateur, derrière un squelette instantané.
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="mx-auto h-[60vh] max-w-[1200px] animate-pulse px-4 py-8" aria-busy />}>
      <AccountShell>{children}</AccountShell>
    </Suspense>
  );
}
