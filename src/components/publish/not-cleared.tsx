'use client';

import { WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Champs vidés à l'écran mais que l'API a gardés (A01-16) : `labels` associe le chemin envoyé au nom du champ. */
export function NotCleared({ refused, labels }: { refused: string[]; labels: Record<string, string> }) {
  const { t: tf } = useDictionary();
  const champs = refused.map((p) => labels[p]).filter(Boolean).join(', ');
  if (!champs) return null;
  return (
    <p role="alert" className="flex gap-2 rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-ink">
      <WarningCircle size={18} className="mt-0.5 shrink-0 text-danger" aria-hidden />
      <span>{tf('site.commun.champs_non_effaces', 'Ces champs n’ont pas pu être vidés, leur ancienne valeur reste enregistrée : {champs}. Écrivez à l’équipe Wisal pour les retirer.', { champs })}</span>
    </p>
  );
}
