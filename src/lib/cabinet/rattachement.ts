'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ApiError } from '@/lib/api';
import { useMe } from '@/lib/session';
import { useProjetAdresse } from './adresse';
import { projetsOuverts, useProjet, useProjets } from './api';
import type { ProjectDetail, ProjectSummary } from './types';

/** Au-delà, un formulaire s'affiche sans attendre la liste des projets : elle n'est qu'une aide. */
const ATTENTE = 3000;

export type Rattachement = {
  projets: ProjectSummary[];
  /** Projet choisi, vide si aucun. */
  id: string;
  choisir: (id: string) => void;
  /** Repères du projet choisi, pour les champs restés vides. */
  projet: ProjectDetail | null;
  attente: boolean;
  /** À ajouter au corps de la demande. */
  corps: () => { cabinetProjectId?: string };
  /** Refus de l'API : un projet supprimé entre-temps disparaît de la liste, la demande peut repartir sans lui. Rend toujours `false` : le message reste à l'écran appelant. */
  refuse: (e: unknown) => false;
  /** Demande partie : le projet affiché ailleurs est à relire. */
  envoye: () => void;
};

/**
 * Rattacher une demande à un projet de cabinet : `?projet=` de l'adresse, sinon le seul projet en cours, toujours modifiable.
 * Avec plusieurs projets et aucune indication, rien n'est choisi à la place de la personne ; `doffice: false` : même avec un
 * seul (céder son cabinet n'avance pas un projet d'installation).
 */
export function useRattachement({ doffice = true } = {}): Rattachement {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const demande = useProjetAdresse();
  const q = useProjets();
  const projets = projetsOuverts(q.data?.items);
  const [choix, setChoix] = useState<string | null>(null);
  const [tard, setTard] = useState(false);
  // Formulaire déjà montré à un visiteur qui se connecte : il ne disparaît pas, sa saisie serait perdue
  if (me === null && !tard) setTard(true);
  useEffect(() => {
    const t = setTimeout(() => setTard(true), ATTENTE);
    return () => clearTimeout(t);
  }, []);
  const propose = projets.find((p) => p.id === demande)?.id ?? (doffice && projets.length === 1 ? projets[0]!.id : '');
  const id = projets.some((p) => p.id === choix) || choix === '' ? choix! : propose;
  const detail = useProjet(id || null);
  return {
    projets,
    id,
    choisir: setChoix,
    projet: id ? (detail.data ?? null) : null,
    attente: !tard && !!me && (q.isPending || (!!id && detail.isPending)),
    corps: () => (id ? { cabinetProjectId: id } : {}),
    refuse: (e) => {
      if (id && e instanceof ApiError && e.status === 404) void qc.invalidateQueries({ queryKey: ['cabinet-projects'] });
      return false;
    },
    envoye: () => {
      if (!id) return;
      void qc.invalidateQueries({ queryKey: ['cabinet-projects'] });
      void qc.invalidateQueries({ queryKey: ['cabinet-project', id] });
    },
  };
}

/**
 * Champ dont le projet propose la valeur tant que la personne n'y a pas touché (l'effacer compte comme une réponse).
 * `depart` : valeur reprise de l'adresse, qui passe avant. `repris` : la valeur affichée est celle du projet.
 */
export function useChampRepris<T>(depart: T | undefined, propose: T | null | undefined, vide: T) {
  const [saisie, setSaisie] = useState<{ v: T } | null>(null);
  const value = saisie ? saisie.v : (depart ?? propose ?? vide);
  return { value, set: (v: T) => setSaisie({ v }), repris: !saisie && value !== vide && value === propose };
}
