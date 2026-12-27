import { useSyncExternalStore } from 'react';

const abonne = (f: () => void) => {
  window.addEventListener('popstate', f);
  return () => window.removeEventListener('popstate', f);
};
/** Identifiant de l'API : jamais envoyé dans une adresse d'API sans ce contrôle. */
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Paramètre de l'adresse, lu dans le navigateur : les fiches et formulaires publics restent ainsi pré-rendus (useSearchParams
 * les suspendrait). Relu après chaque affichage : la valeur est bonne aussi quand l'adresse change pendant la navigation.
 */
export function useParametre(nom: string): string | null {
  return useSyncExternalStore(abonne, () => new URLSearchParams(window.location.search).get(nom), () => null);
}
export function useProjetAdresse(): string | null {
  const v = useParametre('projet');
  return v && UUID.test(v) ? v : null;
}
