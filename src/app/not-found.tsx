import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page introuvable', robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col items-start gap-4 px-4 py-20 sm:px-6">
      <p className="text-sm font-semibold text-brand-ink">Erreur 404</p>
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">Cette page est introuvable</h1>
      <p className="text-subtle">L’annonce a peut-être été louée, vendue ou retirée, ou le lien est incomplet.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link href="/immo" className="inline-flex h-11 items-center rounded-xl bg-brand px-5 font-semibold text-white hover:bg-brand-ink">
          Voir les annonces
        </Link>
        <Link href="/" className="inline-flex h-11 items-center rounded-xl border border-line bg-card px-5 font-semibold text-ink hover:bg-page">
          Retour à l’accueil
        </Link>
      </div>
    </div>
  );
}
