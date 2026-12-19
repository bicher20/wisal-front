import { ArrowClockwise, House } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';

type Texts = { title: string; eyebrow: string; heading: string; text: string; retry: string; home: string; reference: string };

/**
 * Contenu commun des pages d'erreur (error.tsx dans la mise en page avec en-tête, global-error.tsx sans) : en français,
 * bouton « Réessayer » (nouvelle lecture des données), retour à l'accueil, référence technique pour le support.
 */
export function ErrorView({ texts, digest, onRetry }: { texts: Texts; digest?: string | undefined; onRetry: () => void }) {
  return (
    <div role="alert" className="mx-auto flex max-w-[640px] flex-col items-start gap-4 px-4 py-20 sm:px-6">
      <title>{texts.title}</title>
      <p className="text-sm font-semibold text-brand-ink">{texts.eyebrow}</p>
      <h1 className="text-3xl font-bold text-ink sm:text-4xl">{texts.heading}</h1>
      <p className="text-subtle">{texts.text}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={onRetry} className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 font-semibold text-white hover:bg-brand-ink">
          <ArrowClockwise size={18} aria-hidden />
          {texts.retry}
        </button>
        <Link href="/" className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-card px-5 font-semibold text-ink hover:bg-page">
          <House size={18} aria-hidden />
          {texts.home}
        </Link>
      </div>
      {digest && <p className="text-xs text-subtle">{texts.reference.replace('{ref}', digest)}</p>}
    </div>
  );
}
