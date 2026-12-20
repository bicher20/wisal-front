'use client';

import { useQuery } from '@tanstack/react-query';
import { clientFetch } from '../api';

/** Limites d'envoi en Mo, réglées dans l'admin (Paramètres → Stockage) et appliquées par l'API. */
export type UploadLimits = { imageMb: number; documentMb: number; cvMb: number; labFileMb: number; videoMb: number };
/** Valeurs par défaut de l'API, affichées tant que la réponse n'est pas arrivée. */
export const DEFAULT_UPLOAD_LIMITS: UploadLimits = { imageMb: 10, documentMb: 25, cvMb: 5, labFileMb: 50, videoMb: 80 };

export const mb = (n: number) => n * 1024 * 1024;

/** Limites courantes (une requête par session, gardée 5 minutes) : le site vérifie et annonce les mêmes que l'API. */
export function useUploadLimits(): UploadLimits {
  const q = useQuery({
    queryKey: ['upload-limits'],
    queryFn: () => clientFetch<UploadLimits>('/api/uploads/limits'),
    staleTime: 5 * 60_000,
    retry: 1,
  });
  return q.data ?? DEFAULT_UPLOAD_LIMITS;
}
