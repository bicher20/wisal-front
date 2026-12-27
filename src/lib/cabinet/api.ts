'use client';

import { toast } from '@heroui/react';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { readInOrder, readStart } from '@/lib/reading-order';
import { useMe } from '@/lib/session';
import { useEffect, useMemo } from 'react';
import { etapesUtiles, type Modele } from './etapes';
import type { ItemInput, Kind, ProjectDetail, ProjectSummary } from './types';

export const LISTE = ['cabinet-projects'];
const cle = (id: string) => ['cabinet-project', id];
const base = '/api/cabinet-projects';

/** Mes projets, puis ceux que ma structure partage. Rien n'est demandé pour un visiteur. */
export function useProjets(actif = true) {
  const { data: me } = useMe();
  return useQuery({ queryKey: LISTE, enabled: !!me && actif, queryFn: () => clientFetch<{ items: ProjectSummary[] }>(base) });
}
/** Projets auxquels ce compte peut rattacher quelque chose : les siens, en cours. */
export const projetsOuverts = (items: ProjectSummary[] | undefined) => (items ?? []).filter((p) => p.role === 'owner' && p.status === 'active');

export function useProjet(id: string | null) {
  return useQuery({ queryKey: cle(id ?? ''), enabled: !!id, structuralSharing: false, refetchOnWindowFocus: 'always', queryFn: () => readInOrder(() => clientFetch<ProjectDetail>(`${base}/${id}`)) });
}

/** Réponse d'un geste : elle remplace l'écran, sauf si une réponse à un geste plus récent y est déjà. */
function recevoir(qc: QueryClient, id: string, d: ProjectDetail) {
  qc.setQueryData<ProjectDetail>(cle(id), (vu) => (vu && readStart(vu) > readStart(d) ? vu : d));
}

export type Geste = { path: string; method?: 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown };

/**
 * Geste sur un projet. L'API rend le projet à jour (ou rien, pour un retrait). Une lecture partie avant le geste est
 * abandonnée, et le projet est relu une fois les gestes en cours terminés : l'écran finit toujours sur l'état enregistré.
 */
export function useGeste(id: string, { silencieux = false } = {}) {
  const qc = useQueryClient();
  const mutationKey = cle(id);
  return useMutation({
    mutationKey,
    onMutate: () => qc.cancelQueries({ queryKey: cle(id) }),
    mutationFn: async ({ path, ...init }: Geste) => {
      const url = `${base}/${id}${path}`;
      if (init.method === 'DELETE') return void (await clientFetch(url, init));
      return readInOrder(() => clientFetch<ProjectDetail>(url, init));
    },
    onSuccess: (d) => {
      if (d) recevoir(qc, id, d);
    },
    onError: (e) => {
      if (!silencieux) toast.danger(errorMessage(e));
    },
    onSettled: () => {
      if (qc.isMutating({ mutationKey }) <= 1) void qc.invalidateQueries({ queryKey: cle(id) });
      void qc.invalidateQueries({ queryKey: LISTE });
    },
  });
}

/** Ajoute une annonce, un produit, un professionnel ou une simulation à l'un de mes projets. */
export function useAjout(onFait?: (projetId: string) => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ projet, item }: { projet: string; item: ItemInput }) => readInOrder(() => clientFetch<ProjectDetail>(`${base}/${projet}/items`, { body: item })),
    onSuccess: (d, { projet }) => {
      recevoir(qc, projet, d);
      void qc.invalidateQueries({ queryKey: LISTE });
      onFait?.(projet);
    },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 404) void qc.invalidateQueries({ queryKey: LISTE });
      toast.danger(errorMessage(e));
    },
  });
}

export function useCreation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ body, key }: { body: unknown; key: string }) => readInOrder(() => clientFetch<ProjectDetail>(base, { body, key })),
    onSuccess: (d) => {
      recevoir(qc, d.id, d);
      void qc.invalidateQueries({ queryKey: LISTE });
    },
  });
}

/** Suppression : les demandes restent, détachées. */
export function useSuppression(id: string) {
  const qc = useQueryClient();
  return async () => {
    await clientFetch(`${base}/${id}`, { method: 'DELETE' });
    qc.removeQueries({ queryKey: cle(id) });
    void qc.invalidateQueries({ queryKey: LISTE });
    void qc.invalidateQueries({ queryKey: ['my-projects'] });
  };
}

/** Étapes de ce type de projet, telles que l'API les définit. */
export function useEtapes(kind: Kind) {
  const { data } = useQuery({ queryKey: ['cabinet-project-model'], staleTime: Infinity, retry: false, queryFn: () => clientFetch<Modele>(`${base}/model`) });
  return useMemo(() => etapesUtiles(kind, data), [kind, data]);
}

/** Dit à l'API que le propriétaire regarde son projet, une fois la page affichée. Un échec ne gêne personne : la prochaine visite comptera. */
export function useVisite(id: string, actif: boolean) {
  useEffect(() => {
    if (actif) clientFetch(`${base}/${id}/visits`, { method: 'POST' }).catch(() => undefined);
  }, [id, actif]);
}

/** Comptes à qui un projet de cabinet est proposé ; tout compte qui en a déjà un le retrouve. */
export const concerne = (accountType: string | undefined) => ['practitioner', 'student', 'buyer'].includes(accountType ?? '');
