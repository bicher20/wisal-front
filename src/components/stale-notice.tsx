'use client';

import { useDictionary } from '@/lib/content/use-dictionary';

type Query = { isError: boolean; data: unknown; refetch: () => unknown };

/**
 * Panne à la relecture d'une liste déjà affichée : la liste reste, avec cet avertissement discret. À poser au-dessus d'une
 * liste qui teste `!q.data` pour son message d'erreur (et non `q.isError`, qui remplacerait la liste).
 */
export function StaleNotice({ query }: { query: Query }) {
  const { t: tf } = useDictionary();
  if (!query.isError || !query.data) return null;
  return (
    <p role="status" className="mb-3 text-sm text-subtle" data-testid="non-actualise">
      {tf('vide.non_actualise', 'La mise à jour a échoué : ces informations peuvent dater un peu.')}{' '}
      <button type="button" onClick={() => void query.refetch()} className="font-semibold text-brand-ink hover:underline">
        {tf('site.commun.reessayer', 'Réessayer')}
      </button>
    </p>
  );
}
