'use client';

import { useQuery } from '@tanstack/react-query';
import { clientFetch } from '@/lib/api';
import type { CareerMeta } from '@/lib/career/types';

export function useCareerMeta() {
  return useQuery({ queryKey: ['career-meta'], staleTime: 3_600_000, queryFn: () => clientFetch<CareerMeta>('/api/career/meta') });
}
