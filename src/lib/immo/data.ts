import { dictRecord } from '@/lib/content/current';
import { cacheLife, cacheTag } from 'next/cache';
import { isApiUnavailable, isInvalidQuery, OUTAGE_LIFE, serverGet } from '../api';
import type { ImmoMeta, ListingDetail, SearchResult } from './types';

/** `featured: 'false'` : page sans encart « À la une » (ville, type) ; les mises en avant sont alors dans la liste, sinon elles manqueraient. */
export type ImmoFilters = {
  featured?: 'false';
  city?: string;
  district?: string;
  transaction?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  minSurface?: string;
  elevator?: string;
  parking?: string;
  q?: string;
  sort?: string;
  page?: string;
};

/*
 * Repli si l'API est injoignable (build en CI, redémarrage) : résultat vide mis en cache quelques secondes seulement.
 * Un cacheLife court exclut ce contenu du pré-rendu : il est recalculé à la demande dès que l'API répond.
 */
const EMPTY_SEARCH: SearchResult = { items: [], total: 0, page: 1, perPage: 20, pages: 0 };
const EMPTY_META: ImmoMeta = { transactions: {}, categories: {}, priceUnits: {} };

/** Résultats mis en cache 1 minute par combinaison de filtres (rapide pour les visiteurs et les robots). */
export async function searchImmo(filters: ImmoFilters): Promise<SearchResult> {
  'use cache';
  cacheTag('immo-listings');
  try {
    const r = await serverGet<SearchResult>('/api/immo/listings', { query: { ...filters, perPage: 20 } });
    cacheLife('minutes');
    return r;
  } catch (err) {
    if (isInvalidQuery(err)) {
      cacheLife('minutes');
      return EMPTY_SEARCH;
    }
    if (!isApiUnavailable(err)) throw err;
    cacheLife(OUTAGE_LIFE);
    return { ...EMPTY_SEARCH, unavailable: true };
  }
}

export async function getImmoListing(slug: string): Promise<ListingDetail | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag(`immo-listing-${slug}`);
  try {
    return await serverGet<ListingDetail>(`/api/immo/listings/${encodeURIComponent(slug)}`);
  } catch (err) {
    if ((err as { status?: number }).status === 404) return null;
    throw err;
  }
}

export async function getImmoMeta(): Promise<ImmoMeta> {
  'use cache';
  cacheTag('taxonomy');
  try {
    const r = await serverGet<ImmoMeta>('/api/immo/meta');
    cacheLife('hours');
    return r;
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife('seconds');
    return EMPTY_META;
  }
}

// @dictionnaire option.details_immo
export const DETAIL_LABELS: Record<string, string> = dictRecord('option.details_immo', {
  floor: 'Étage',
  elevator: 'Ascenseur',
  roomsPossible: 'Salles possibles',
  waterAndDrainage: 'Arrivées d’eau et évacuations',
  electricalPowerKva: 'Puissance électrique (kVA)',
  parking: 'Parking',
  accessibility: 'Accessible PMR',
  airConditioning: 'Climatisation',
  streetVisibility: 'Visibilité sur rue',
  professionalUseAllowed: 'Usage professionnel autorisé',
  availableFrom: 'Disponible à partir du',
  monthlyCharges: 'Charges mensuelles (MAD)',
  depositMonths: 'Caution (mois)',
});
