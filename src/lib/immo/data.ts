import { cacheLife, cacheTag } from 'next/cache';
import { serverGet } from '../api';
import type { ImmoMeta, ListingDetail, SearchResult } from './types';

export type ImmoFilters = {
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

/** Résultats mis en cache 1 minute par combinaison de filtres (rapide pour les visiteurs et les robots). */
export async function searchImmo(filters: ImmoFilters): Promise<SearchResult> {
  'use cache';
  cacheLife('minutes');
  cacheTag('immo-listings');
  return serverGet<SearchResult>('/api/immo/listings', { query: { ...filters, perPage: 20 } });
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
  cacheLife('hours');
  return serverGet<ImmoMeta>('/api/immo/meta');
}

export const DETAIL_LABELS: Record<string, string> = {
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
};
