import { useQueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { PROJECT_PATH } from '@/lib/rubrics';
import { LISTE } from './api';
import type { ProjectSummary } from './types';

export const CREATION = '/espace/projets/nouveau';
export const LISTE_PROJETS = '/espace/projets';

/**
 * La seule entrée de « Mon projet de cabinet » pour une personne connectée : aucun projet, la création ; un seul en cours, ce projet ; sinon
 * (plusieurs, en pause, archivés, ou partagés par une structure), la liste. Un visiteur va sur la page publique.
 */
export function destination(items: Pick<ProjectSummary, 'id' | 'role' | 'status'>[]): string {
  const actifs = items.filter((p) => p.role === 'owner' && p.status === 'active');
  if (actifs.length === 1) return `${LISTE_PROJETS}/${actifs[0]!.id}`;
  return items.length ? LISTE_PROJETS : CREATION;
}

/**
 * Adresse du lien « Mon projet de cabinet ». Les projets déjà lus donnent la bonne page tout de suite ; sinon `repli`, qui aiguille elle-même :
 * aucune lecture n'est ajoutée à chaque page du site pour un simple lien. Une liste à relire (projet créé ou supprimé depuis) ne compte pas.
 */
export function useDestination(repli: string = PROJECT_PATH): string {
  const qc = useQueryClient();
  return useSyncExternalStore(
    (f) => qc.getQueryCache().subscribe(f),
    () => {
      const lu = qc.getQueryState<{ items: ProjectSummary[] }>(LISTE);
      return lu?.data && !lu.isInvalidated ? destination(lu.data.items) : repli;
    },
    () => repli,
  );
}
