'use client';

import { useQuery } from '@tanstack/react-query';
import { clientFetch } from './api';

/** GET /api/account/usages : ce que le compte utilise vraiment, et ce qu'il peut publier (mêmes règles que les routes de l'API). */
export type Usages = {
  activity: Record<'listings' | 'transfers' | 'resales' | 'career' | 'lab' | 'academy' | 'orders' | 'pro', boolean>;
  canPublish: Record<'listing' | 'resale' | 'job' | 'course', boolean>;
};

/** Absent (lecture en cours, API en panne ou plus ancienne) : l'écran s'en tient au profil et ne cache rien. */
export const useUsages = (enabled: boolean) => useQuery({ queryKey: ['account-usages'], enabled, staleTime: 60_000, queryFn: () => clientFetch<Usages>('/api/account/usages') });
