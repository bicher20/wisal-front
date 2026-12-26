import { cacheLife, cacheTag } from 'next/cache';
import { serverGet, FALLBACK_LIFE } from '../api';
import { setCurrentDictionary } from './current';
import { dictTools, EMPTY_DICTIONARY, type Dictionary } from './shared';

/** Étiquette de cache revalidée par l'API à chaque modification dans l'admin. */
export const CONTENT_TAG = 'content-dictionary';

/**
 * Dictionnaire du site (une requête, mis en cache et revalidé aussitôt par l'API après une modification).
 * API injoignable (build en CI, panne) : dictionnaire vide une minute, donc textes par défaut du code.
 */
export async function getDictionary(): Promise<Dictionary> {
  'use cache';
  cacheTag(CONTENT_TAG);
  try {
    const d = await serverGet<Dictionary>('/api/content/dictionary');
    cacheLife('hours');
    return { texts: d.texts ?? {}, lists: d.lists ?? {} };
  } catch {
    // API injoignable : textes par défaut gardés une minute. Pas « seconds » : un cache aussi court est traité comme
    // donnée dynamique au pré-rendu et casserait le build (en-tête et pied de page sont dans la mise en page racine).
    cacheLife(FALLBACK_LIFE);
    return EMPTY_DICTIONARY;
  }
}

/** Outils de lecture côté serveur : `const { t, label } = await dict();`. */
export async function dict() {
  const d = await getDictionary();
  setCurrentDictionary(d);
  return dictTools(d);
}
