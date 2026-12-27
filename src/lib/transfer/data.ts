import { cacheLife, cacheTag } from 'next/cache';
import { isApiUnavailable, isInvalidQuery, OUTAGE_LIFE, serverGet } from '../api';
import type { Nda, TransferDetail, TransferMeta, TransferSearch } from './types';

/** `featured: 'false'` : voir ImmoFilters. */
export type TransferFilters = { featured?: 'false'; city?: string; transaction?: string; category?: string; revenueRange?: string; minChairs?: string; maxPrice?: string; q?: string; sort?: string; page?: string };

// Repli si l'API ne répond pas (build en CI) : vide, mis en cache quelques secondes seulement
const EMPTY: TransferSearch = { items: [], total: 0, page: 1, perPage: 24, pages: 0 };
const EMPTY_META: TransferMeta = { transactions: {}, practiceTypes: {}, revenueRanges: {} };

export async function searchTransfer(filters: TransferFilters): Promise<TransferSearch> {
  'use cache';
  cacheTag('transfer-listings');
  try {
    const r = await serverGet<TransferSearch>('/api/transfer/listings', { query: { ...filters, perPage: 24 } });
    cacheLife('minutes');
    return r;
  } catch (err) {
    if (isInvalidQuery(err)) {
      cacheLife('minutes');
      return EMPTY;
    }
    if (!isApiUnavailable(err)) throw err;
    cacheLife(OUTAGE_LIFE);
    return { ...EMPTY, unavailable: true };
  }
}

export async function getTransferListing(slug: string): Promise<TransferDetail | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag(`transfer-listing-${slug}`);
  try {
    return await serverGet<TransferDetail>(`/api/transfer/listings/${encodeURIComponent(slug)}`);
  } catch (err) {
    if ((err as { status?: number }).status === 404) return null;
    throw err;
  }
}

export async function getTransferMeta(): Promise<TransferMeta> {
  'use cache';
  cacheTag('taxonomy');
  // Libellés (expérience, statuts, tranches…) modifiables dans l'admin : revalidés avec le dictionnaire
  cacheTag('content-dictionary');
  try {
    const r = await serverGet<TransferMeta>('/api/transfer/meta');
    cacheLife('hours');
    return r;
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife('seconds');
    return EMPTY_META;
  }
}

export async function getNda(): Promise<Nda | null> {
  'use cache';
  try {
    const r = await serverGet<Nda>('/api/transfer/nda');
    cacheLife('hours');
    return r;
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife('seconds');
    return null;
  }
}
