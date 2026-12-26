import { cacheLife, cacheTag } from 'next/cache';
import { serverGet, FALLBACK_LIFE } from '../api';
import type { SiteInfo } from './types';

/** Étiquette de cache revalidée par l'API après un changement de Paramètres › Société et contact. */
export const SITE_INFO_TAG = 'site-info';

/**
 * Identité de l'éditeur, contact et boutons WhatsApp (une requête, mise en cache, revalidée aussitôt par l'API).
 * API injoignable (build en CI, panne) : null une minute ; le site masque alors ces éléments au lieu d'afficher des
 * coordonnées inventées.
 */
export async function getSiteInfo(): Promise<SiteInfo | null> {
  'use cache';
  cacheTag(SITE_INFO_TAG);
  try {
    const info = await serverGet<SiteInfo>('/api/site/info');
    cacheLife('hours');
    return info;
  } catch {
    cacheLife(FALLBACK_LIFE);
    return null;
  }
}
