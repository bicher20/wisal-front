import { cacheLife } from 'next/cache';
import { FALLBACK_LIFE, isApiUnavailable, serverGet } from '../api';
import { carteConfiguree } from './choix';
import type { ProviderConfig } from './types';

/**
 * La page réserve la place d'une carte seulement si un fournisseur est réglé (UX-004). Sans clé ni tuiles, la liste prend toute la
 * largeur dès le premier affichage : rien ne bouge ensuite.
 */
export async function carteDisponible(): Promise<boolean> {
  'use cache';
  try {
    const c = await serverGet<ProviderConfig>('/api/geo/provider');
    cacheLife('minutes');
    return carteConfiguree(c);
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife(FALLBACK_LIFE);
    return false;
  }
}
