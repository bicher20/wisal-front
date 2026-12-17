import { LockKey, ShieldCheck, UserCircleCheck } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { SellForm } from '@/components/transfer/sell-form';
import { getTransferMeta } from '@/lib/transfer/data';

export const metadata: Metadata = {
  title: 'Céder son cabinet dentaire en toute confidentialité',
  description: 'Vendez ou transmettez votre cabinet dentaire au Maroc avec Wisal : annonce anonyme, repreneurs vérifiés, engagement de confidentialité et accompagnement jusqu’à la signature.',
  alternates: { canonical: '/transfer/ceder' },
};

export default function Page() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 lg:px-8">
      <nav aria-label="Fil d’Ariane" className="mb-4 text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span>{' '}
        <Link href="/transfer" className="hover:text-ink">Transfer</Link> <span aria-hidden>/</span> <span className="text-subtle">Céder mon cabinet</span>
      </nav>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Céder mon cabinet</h1>
          <p className="mb-6 mt-1 max-w-2xl text-subtle">Décrivez votre projet : un conseiller Wisal vous rappelle, prépare avec vous une annonce anonyme et ne transmet votre dossier qu’à des repreneurs vérifiés.</p>
          <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
            <Form />
          </Suspense>
        </div>
        <aside className="grid gap-3 lg:self-start">
          {[
            { icon: LockKey, t: 'Anonymat garanti', d: 'Ni votre nom ni votre adresse ne sont publiés.' },
            { icon: UserCircleCheck, t: 'Repreneurs vérifiés', d: 'Chaque demande est étudiée par l’équipe Wisal avant de vous être présentée.' },
            { icon: ShieldCheck, t: 'Confidentialité signée', d: 'Les repreneurs acceptent un engagement de confidentialité avant tout accès au dossier.' },
          ].map((x) => (
            <div key={x.t} className="flex gap-3 rounded-[var(--radius)] border border-line bg-card p-4">
              <x.icon size={24} className="shrink-0 text-brand" aria-hidden />
              <span>
                <span className="block font-semibold text-ink">{x.t}</span>
                <span className="text-sm text-subtle">{x.d}</span>
              </span>
            </div>
          ))}
          <Link href="/transfer/estimation" className="text-sm font-semibold text-brand-ink hover:underline">Estimer d’abord la valeur de mon cabinet</Link>
        </aside>
      </div>
    </div>
  );
}

async function Form() {
  return <SellForm meta={await getTransferMeta()} />;
}
