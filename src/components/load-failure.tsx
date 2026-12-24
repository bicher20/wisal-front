import type { ReactNode } from 'react';
import { isApiUnavailable } from '@/lib/api';
import { Unavailable } from './unavailable';

/**
 * Lecture sans donnée à montrer. Panne : « momentanément indisponible » et « Réessayer ». Refus de l'API : le message de
 * l'écran (« introuvable »…). À afficher seulement si `data` manque (`if (!q.data)`, jamais `if (q.isError)`) : une panne à la
 * relecture garde ainsi l'écran, la donnée déjà lue et la saisie en cours ; un refus efface la donnée (createQueryClient).
 */
export function LoadFailure({ error, onRetry, children }: { error: unknown; onRetry: () => void; children: ReactNode }) {
  if (error && isApiUnavailable(error)) return <Unavailable onRetry={onRetry} />;
  return <p role="alert" className="text-sm text-danger">{children}</p>;
}
