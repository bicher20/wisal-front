import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import Link from 'next/link';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('site.commun.page_introuvable', 'Page introuvable'), robots: { index: false, follow: true } };
}

export default async function NotFound() {
  const { t: tf } = await dict();
  return (
    <div className="mx-auto grid max-w-[1100px] items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-[minmax(0,1fr)_360px] md:py-20">
      <div className="flex flex-col items-start gap-4">
      <p className="text-sm font-semibold text-brand-ink">{tf('site.commun.erreur_404', 'Erreur 404')}</p>
      <h1 className="text-3xl font-bold text-brand-ink sm:text-4xl">{tf('site.commun.cette_page_est_introuvable', 'Cette page est introuvable')}</h1>
      <p className="text-subtle">{tf('site.commun.l_annonce_a_peut_etre_ete_louee_vendue', 'L’annonce a peut-être été louée, vendue ou retirée, ou le lien est incomplet.')}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link href="/immo" className="inline-flex h-11 items-center rounded-full bg-brand px-5 font-semibold text-white hover:bg-brand-hover">
          {tf('site.commun.voir_les_annonces', 'Voir les annonces')}</Link>
        <Link href="/" className="inline-flex h-11 items-center rounded-full border-[1.5px] border-line-strong bg-card px-5 font-semibold text-brand-ink hover:border-brand">
          {tf('site.commun.retour_a_l_accueil', 'Retour à l’accueil')}</Link>
      </div>
    </div>
      {/* Illustration décorative du site (SVG original) */}
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG statique décoratif, aussi rendu par global-error (sans optimiseur d’images) */}
      <img src="/illustrations/introuvable.svg" alt="" width={360} height={360} className="mx-auto hidden w-full max-w-[360px] rounded-[2rem] md:block" />
    </div>
  );
}
