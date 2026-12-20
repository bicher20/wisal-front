import { ArrowClockwise, House } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';

type Texts = { title: string; eyebrow: string; heading: string; text: string; retry: string; home: string; reference: string };

/**
 * Contenu commun des pages d'erreur (error.tsx dans la mise en page avec en-tête, global-error.tsx sans) : en français,
 * bouton « Réessayer » (nouvelle lecture des données), retour à l'accueil, référence technique pour le support.
 */
export function ErrorView({ texts, digest, onRetry }: { texts: Texts; digest?: string | undefined; onRetry: () => void }) {
  return (
    <div className="mx-auto grid max-w-[1100px] items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-[minmax(0,1fr)_360px] md:py-20">
      <div role="alert" className="flex flex-col items-start gap-4">
      <title>{texts.title}</title>
      <p className="text-sm font-semibold text-brand-ink">{texts.eyebrow}</p>
      <h1 className="text-3xl font-bold text-brand-ink sm:text-4xl">{texts.heading}</h1>
      <p className="text-subtle">{texts.text}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={onRetry} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 font-semibold text-white hover:bg-brand-hover">
          <ArrowClockwise size={18} aria-hidden />
          {texts.retry}
        </button>
        <Link href="/" className="inline-flex h-11 items-center gap-2 rounded-full border-[1.5px] border-line-strong bg-card px-5 font-semibold text-brand-ink hover:border-brand">
          <House size={18} aria-hidden />
          {texts.home}
        </Link>
      </div>
      {digest && <p className="text-xs text-subtle">{texts.reference.replace('{ref}', digest)}</p>}
    </div>
      {/* Illustration décorative du site (SVG original) */}
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG statique décoratif, aussi rendu par global-error (sans optimiseur d’images) */}
      <img src="/illustrations/introuvable.svg" alt="" width={360} height={360} className="mx-auto hidden w-full max-w-[360px] rounded-[2rem] md:block" />
    </div>
  );
}
