import { cacheLife, cacheTag } from 'next/cache';
import { serverGet } from '../api';
import { dictTools, EMPTY_DICTIONARY, type Dictionary } from './shared';

/** Étiquette de cache revalidée par l'API à chaque modification dans l'admin. */
export const CONTENT_TAG = 'content-dictionary';

/**
 * Dictionnaire du site (une requête, mis en cache et revalidé aussitôt par l'API après une modification).
 * API injoignable (build en CI, panne) : dictionnaire vide quelques secondes, donc textes par défaut du code.
 */
export async function getDictionary(): Promise<Dictionary> {
  'use cache';
  cacheTag(CONTENT_TAG);
  try {
    const d = await serverGet<Dictionary>('/api/content/dictionary');
    cacheLife('hours');
    return { texts: d.texts ?? {}, lists: d.lists ?? {} };
  } catch {
    cacheLife('seconds');
    return EMPTY_DICTIONARY;
  }
}

/** Outils de lecture côté serveur : `const { t, label } = await dict();`. */
export async function dict() {
  return dictTools(await getDictionary());
}
