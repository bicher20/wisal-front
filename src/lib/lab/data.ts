import { cacheLife, cacheTag } from 'next/cache';
import { isApiUnavailable, isInvalidQuery, OUTAGE_LIFE, serverGet } from '../api';
import type { Directory, LabDetail, LabMeta } from './types';

export type DirectoryFilters = { city?: string; workType?: string; material?: string; digital?: string; verified?: string; q?: string; page?: string };

const EMPTY: Directory = { items: [], total: 0, page: 1, pages: 1 };

/** Annuaire mis en cache 1 minute par combinaison de filtres ; repli vide quelques secondes si l'API ne répond pas. */
export async function searchLabs(filters: DirectoryFilters): Promise<Directory> {
  'use cache';
  cacheTag('lab-directory');
  try {
    const r = await serverGet<Directory>('/api/lab/labs', { query: filters });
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

export async function getLab(slug: string): Promise<LabDetail | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag('lab-directory', `lab-${slug}`);
  try {
    return await serverGet<LabDetail>(`/api/lab/labs/${encodeURIComponent(slug)}`);
  } catch (err) {
    const status = (err as { status?: number }).status;
    if (status === 404 || status === 400) return null;
    throw err;
  }
}

export async function getLabMeta(): Promise<LabMeta | null> {
  'use cache';
  cacheTag('taxonomy');
  try {
    const r = await serverGet<LabMeta>('/api/lab/meta');
    cacheLife('hours');
    return r;
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife('seconds');
    return null;
  }
}
