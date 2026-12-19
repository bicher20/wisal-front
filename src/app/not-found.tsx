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
    <div className="mx-auto flex max-w-[640px] flex-col items-start gap-4 px-4 py-20 sm:px-6">
      <p className="text-sm font-semibold text-brand-ink">{tf('site.commun.erreur_404', 'Erreur 404')}</p>
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">{tf('site.commun.cette_page_est_introuvable', 'Cette page est introuvable')}</h1>
      <p className="text-subtle">{tf('site.commun.l_annonce_a_peut_etre_ete_louee_vendue', 'L’annonce a peut-être été louée, vendue ou retirée, ou le lien est incomplet.')}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link href="/immo" className="inline-flex h-11 items-center rounded-xl bg-brand px-5 font-semibold text-white hover:bg-brand-ink">
          {tf('site.commun.voir_les_annonces', 'Voir les annonces')}</Link>
        <Link href="/" className="inline-flex h-11 items-center rounded-xl border border-line bg-card px-5 font-semibold text-ink hover:bg-page">
          {tf('site.commun.retour_a_l_accueil', 'Retour à l’accueil')}</Link>
      </div>
    </div>
  );
}
