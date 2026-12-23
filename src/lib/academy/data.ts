import { cacheLife, cacheTag } from 'next/cache';
import { isApiUnavailable, isInvalidQuery, OUTAGE_LIFE, serverGet } from '../api';
import { FALLBACK_META } from './data-fallback';
import type { AcademyMeta, CourseDetail, CourseSearch } from './types';

export { FALLBACK_META };

export type AcademyFilters = {
  q?: string;
  theme?: string;
  /** Tag commun (slug). */
  tag?: string;
  format?: string;
  audience?: string;
  city?: string;
  from?: string;
  to?: string;
  maxPrice?: string;
  free?: string;
  sort?: string;
  page?: string;
};

const EMPTY: CourseSearch = { items: [], total: 0, page: 1, perPage: 20, pages: 0 };

/** Catalogue mis en cache 1 minute par combinaison de filtres ; repli vide de quelques secondes si l'API ne répond pas. */
export async function searchCourses(filters: AcademyFilters): Promise<CourseSearch> {
  'use cache';
  cacheTag('academy-courses');
  try {
    const r = await serverGet<CourseSearch>('/api/academy/courses', { query: { ...filters, perPage: 20 } });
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

/** Fiche publique (version visiteur, sans lien privé) mise en cache 1 minute. */
export async function getCourse(slug: string): Promise<CourseDetail | null> {
  'use cache';
  cacheLife('minutes');
  // Étiquette de la liste aussi : toute modification d'une formation par l'équipe ou l'organisme revalide les fiches
  cacheTag('academy-courses', `academy-course-${slug}`);
  try {
    return await serverGet<CourseDetail>(`/api/academy/courses/${encodeURIComponent(slug)}`);
  } catch (err) {
    const status = (err as { status?: number }).status;
    if (status === 404 || status === 400) return null;
    throw err;
  }
}

export async function getAcademyMeta(): Promise<AcademyMeta> {
  'use cache';
  cacheTag('taxonomy');
  try {
    const r = await serverGet<AcademyMeta>('/api/academy/meta');
    cacheLife('minutes');
    return r;
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife('seconds');
    return FALLBACK_META;
  }
}
