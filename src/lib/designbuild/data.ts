import { cacheLife, cacheTag } from 'next/cache';
import { isApiUnavailable, isInvalidQuery, OUTAGE_LIFE, serverGet } from '../api';
import type { DesignBuildMeta, Inspiration, ProDetail, ProSearch, Rubric } from './types';

/*
 * Même stratégie que les autres rubriques : API injoignable (build en CI) → résultat vide
 * mis en cache quelques secondes seulement, recalculé dès que l'API répond.
 */
const EMPTY: ProSearch = { items: [], total: 0, page: 1, perPage: 24, pages: 0 };
export const EMPTY_META: DesignBuildMeta = { designServices: {}, buildTrades: {}, timelines: {}, premises: {}, priceUnits: {} };

export type ProFilters = { city?: string; service?: string; verified?: string; q?: string; page?: string };

export async function searchPros(rubric: Rubric, filters: ProFilters): Promise<ProSearch> {
  'use cache';
  cacheTag('designbuild-pros');
  try {
    const r = await serverGet<ProSearch>('/api/pros', { query: { rubric, ...filters } });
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

export async function getPro(slug: string): Promise<ProDetail | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag('designbuild-pros', `designbuild-pro-${slug}`);
  try {
    return await serverGet<ProDetail>(`/api/pros/${encodeURIComponent(slug)}`);
  } catch (err) {
    if ((err as { status?: number }).status === 404) return null;
    throw err;
  }
}

export async function getDesignBuildMeta(): Promise<DesignBuildMeta> {
  'use cache';
  try {
    const r = await serverGet<DesignBuildMeta>('/api/pros/meta');
    cacheLife('hours');
    return r;
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife('seconds');
    return EMPTY_META;
  }
}

export async function listInspirations(rubric: Rubric): Promise<Inspiration[]> {
  'use cache';
  cacheTag('designbuild-inspirations');
  try {
    const r = await serverGet<{ items: Inspiration[] }>('/api/inspirations', { query: { rubric, perPage: 12 } });
    cacheLife('minutes');
    return r.items;
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife('seconds');
    return [];
  }
}
