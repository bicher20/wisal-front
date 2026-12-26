import { cacheLife, cacheTag } from 'next/cache';
import { serverGet, FALLBACK_LIFE } from '../api';

/** Nombre de contenus publiés par rubrique (annonces, offres, formations, produits…) ; rubrique absente = pas de compteur. */
export type RubricCounts = Partial<Record<string, number>>;

/**
 * Compteurs de la grille des rubriques (accueil) : `GET /api/seo/counts`, cache de quelques minutes.
 * API injoignable : aucun compteur (jamais « 0 » affiché par erreur).
 */
export async function getRubricCounts(): Promise<RubricCounts> {
  'use cache';
  cacheTag('sitemap', 'rubric-counts');
  try {
    const r = await serverGet<{ counts: RubricCounts }>('/api/seo/counts');
    cacheLife('minutes');
    return r.counts ?? {};
  } catch {
    cacheLife(FALLBACK_LIFE);
    return {};
  }
}
