'use client';

import { useQuery } from '@tanstack/react-query';
import { clientFetch } from '../api';
import { useMe } from '../session';
import { FALLBACK_META } from './data-fallback';
import type { AcademyMeta } from './types';

export function useAcademyMeta() {
  return useQuery({ queryKey: ['academy-meta'], staleTime: 300_000, queryFn: () => clientFetch<AcademyMeta>('/api/academy/meta'), placeholderData: FALLBACK_META });
}

/** Organismes administrés + droit de publier au nom de Wisal (équipe). */
export function useOrganizerContext() {
  const { data: me } = useMe();
  const orgs = useQuery({ queryKey: ['academy-my-orgs'], enabled: !!me, queryFn: () => clientFetch<{ items: { id: string; name: string; city: string | null; verified: boolean }[] }>('/api/academy/manage/organizations') });
  return { orgs, isStaff: me?.kind === 'staff' };
}
