import { cacheLife, cacheTag } from 'next/cache';
import { ApiError, serverGet, FALLBACK_LIFE } from '../api';
import type { Block, MediaMap } from './blocks';

/**
 * Page par blocs du CMS (accueil « accueil », pages de rubrique « rubrique-<clé> »), publiée.
 * Absente ou API injoignable : null, la page affiche alors ses blocs par défaut (le contenu d'avant l'admin).
 */
export async function getBlockPage(slug: string): Promise<{ title: string; blocks: Block[]; version: number; media?: MediaMap } | null> {
  'use cache';
  cacheTag('cms-page', `cms-page-${slug}`);
  try {
    const p = await serverGet<{ title: string; blocks: Block[]; version: number; media?: MediaMap }>(`/api/cms/pages/page/${slug}`);
    cacheLife('hours');
    return p;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) cacheLife('minutes');
    // API injoignable : contenu par défaut une minute (« seconds » serait dynamique au pré-rendu, voir dictionary.ts)
    else cacheLife(FALLBACK_LIFE);
    return null;
  }
}
