import { cacheLife, cacheTag } from 'next/cache';
import { isApiUnavailable, isInvalidQuery, OUTAGE_LIFE, serverGet } from '../api';
import type { CampusEvent, CareerMeta, CmsCard, JobDetail, JobSearch } from './types';

/** `featured: 'false'` : voir ImmoFilters. */
export type JobFilters = { featured?: 'false'; city?: string; transaction?: string; category?: string; experienceLevel?: string; schedule?: string; q?: string; tag?: string; sort?: string; page?: string };

/*
 * Même stratégie que les autres rubriques : si l'API est injoignable (build en CI), résultat vide
 * mis en cache quelques secondes seulement, recalculé dès que l'API répond.
 */
const EMPTY: JobSearch = { items: [], total: 0, page: 1, perPage: 12, pages: 0 };
const EMPTY_META: CareerMeta = {
  contractTypes: {},
  professions: {},
  experienceLevels: {},
  schedules: {},
  salaryPeriods: {},
  specialties: {},
  languages: {},
  benefits: {},
  applicationStatuses: {},
  campusEventKinds: {},
  cvUnlockCost: 1,
};

/** 12 offres par page : au-delà, la page d'un téléphone devient interminable (UX-022). */
export async function searchJobs(filters: JobFilters, perPage = 12): Promise<JobSearch> {
  'use cache';
  cacheTag('career-jobs');
  try {
    const r = await serverGet<JobSearch>('/api/career/jobs', { query: { ...filters, perPage } });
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

export async function getJob(slug: string): Promise<JobDetail | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag(`career-job-${slug}`);
  try {
    return await serverGet<JobDetail>(`/api/career/jobs/${encodeURIComponent(slug)}`);
  } catch (err) {
    if ((err as { status?: number }).status === 404) return null;
    throw err;
  }
}

export async function getCareerMeta(): Promise<CareerMeta> {
  'use cache';
  // Listes gérées dans l'admin (Contenus > Catégories) : revalidées par l'API (étiquette `taxonomy`)
  cacheTag('taxonomy');
  // Libellés (expérience, statuts, tranches…) modifiables dans l'admin : revalidés avec le dictionnaire
  cacheTag('content-dictionary');
  try {
    const r = await serverGet<CareerMeta>('/api/career/meta');
    cacheLife('hours');
    return r;
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife('seconds');
    return EMPTY_META;
  }
}

/** null : API injoignable (la page l'annonce, au lieu d'un agenda vide). */
export async function getCampusEvents(): Promise<CampusEvent[] | null> {
  'use cache';
  cacheTag('campus-events');
  try {
    const r = await serverGet<{ items: CampusEvent[] }>('/api/campus/events');
    cacheLife('minutes');
    return r.items;
  } catch (err) {
    if (!isApiUnavailable(err)) throw err;
    cacheLife(OUTAGE_LIFE);
    return null;
  }
}

export async function getCampusEvent(slug: string): Promise<CampusEvent | null> {
  'use cache';
  cacheLife('minutes');
  // Revalidé immédiatement quand l'équipe crée, modifie, dépublie ou supprime un événement
  cacheTag('campus-events', `campus-event-${slug}`);
  try {
    return await serverGet<CampusEvent>(`/api/campus/events/${encodeURIComponent(slug)}`);
  } catch (err) {
    if ((err as { status?: number }).status === 404) return null;
    throw err;
  }
}

/** Guides Campus : pages CMS de type « guide » rattachées à la rubrique campus. */
export async function getCampusGuides(): Promise<CmsCard[]> {
  'use cache';
  try {
    const r = await serverGet<{ items: CmsCard[] }>('/api/cms/pages/guide', { query: { rubric: 'campus', perPage: 6 } });
    cacheLife('minutes');
    return r.items ?? [];
  } catch (err) {
    if (!isApiUnavailable(err) && (err as { status?: number }).status !== 404) throw err;
    cacheLife('seconds');
    return [];
  }
}
