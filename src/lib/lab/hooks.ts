'use client';

import { useQuery } from '@tanstack/react-query';
import { clientFetch } from '../api';
import type { LabMeta, MyLab } from './types';

export function useLabMeta() {
  return useQuery({ queryKey: ['lab-meta'], staleTime: 3_600_000, queryFn: () => clientFetch<LabMeta>('/api/lab/meta') });
}

export function useMyLabs(enabled = true) {
  return useQuery({ queryKey: ['my-labs'], enabled, queryFn: () => clientFetch<{ items: MyLab[] }>('/api/lab/my-labs') });
}
