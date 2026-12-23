'use client';

import { ArrowClockwise, CloudSlash } from '@phosphor-icons/react/dist/ssr';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { useDictionary } from '@/lib/content/use-dictionary';

/**
 * Liste impossible à charger (API en panne, trop lente ou limite de requêtes) : à afficher à la place de l'état vide,
 * qui ferait croire que Wisal n'a aucune offre (A05-3). « Réessayer » relit les données de la page, sauf `onRetry`.
 */
export function Unavailable({ onRetry }: { onRetry?: () => void }) {
  const { t: tf } = useDictionary();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div role="status" className="flex flex-col items-center rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-8 text-center" data-testid="unavailable">
      <CloudSlash size={32} className="text-subtle-2" aria-hidden />
      <p className="mt-2 font-semibold text-ink">{tf('vide.indisponible.titre', 'Ces informations sont momentanément indisponibles')}</p>
      <p className="mx-auto mt-1 max-w-xl text-sm text-subtle">{tf('vide.indisponible.texte', 'Un incident momentané nous empêche de les afficher. Réessayez dans quelques instants.')}</p>
      <button type="button" disabled={pending} aria-busy={pending} onClick={() => (onRetry ? onRetry() : start(() => router.refresh()))} className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60">
        <ArrowClockwise size={18} aria-hidden />
        {tf('site.commun.reessayer', 'Réessayer')}
      </button>
    </div>
  );
}
