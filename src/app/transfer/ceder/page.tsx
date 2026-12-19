import { dict } from '@/lib/content/dictionary';
import { LockKey, ShieldCheck, UserCircleCheck } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { SellForm } from '@/components/transfer/sell-form';
import { getTransferMeta } from '@/lib/transfer/data';
import { Breadcrumb } from '@/components/breadcrumb';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return {
  title: t('site.cession.ceder_son_cabinet_dentaire_en_toute', 'Céder son cabinet dentaire en toute confidentialité'),
  description: t('site.cession.cedez_votre_cabinet_dentaire_au_maroc_en', 'Cédez votre cabinet dentaire au Maroc en toute confidentialité : annonce anonyme, repreneurs vérifiés et accompagnement Wisal jusqu’à la signature.'),
  alternates: { canonical: '/transfer/ceder' },
};
}

export default async function Page() {
  const { t: tf } = await dict();
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb className="mb-4 text-sm text-subtle-2" items={[{ rubric: 'transfer', href: '/transfer' }, { t: ['ariane.ceder', 'Céder mon cabinet'] }]} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">{tf('site.cession.ceder_mon_cabinet', 'Céder mon cabinet')}</h1>
          <p className="mb-6 mt-1 max-w-2xl text-subtle">{tf('site.cession.decrivez_votre_projet_un_conseiller', 'Décrivez votre projet : un conseiller Wisal vous rappelle, prépare avec vous une annonce anonyme et ne transmet votre dossier qu’à des repreneurs vérifiés.')}</p>
          <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
            <Form />
          </Suspense>
        </div>
        <aside className="grid gap-3 lg:self-start">
          {[
            { icon: LockKey, t: tf('site.cession.argument_anonymat', 'Anonymat garanti'), d: tf('site.cession.argument_anonymat_texte', 'Ni votre nom ni votre adresse ne sont publiés.') },
            { icon: UserCircleCheck, t: tf('site.cession.argument_repreneurs', 'Repreneurs vérifiés'), d: tf('site.cession.argument_repreneurs_texte', 'Chaque demande est étudiée par l’équipe Wisal avant de vous être présentée.') },
            { icon: ShieldCheck, t: tf('site.cession.argument_confidentialite', 'Confidentialité signée'), d: tf('site.cession.argument_confidentialite_texte', 'Les repreneurs acceptent un engagement de confidentialité avant tout accès au dossier.') },
          ].map((x) => (
            <div key={x.t} className="flex gap-3 rounded-[var(--radius)] border border-line bg-card p-4">
              <x.icon size={24} className="shrink-0 text-brand" aria-hidden />
              <span>
                <span className="block font-semibold text-ink">{x.t}</span>
                <span className="text-sm text-subtle">{x.d}</span>
              </span>
            </div>
          ))}
          <Link href="/transfer/estimation" className="text-sm font-semibold text-brand-ink hover:underline">{tf('site.cession.estimer_d_abord_la_valeur_de_mon_cabinet', 'Estimer d’abord la valeur de mon cabinet')}</Link>
        </aside>
      </div>
    </div>
  );
}

async function Form() {
  return <SellForm meta={await getTransferMeta()} />;
}
