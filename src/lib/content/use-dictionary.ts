'use client';

import { isServer, useQuery } from '@tanstack/react-query';
import { clientFetch } from '../api';
import { cityNames } from './cities';
import { setCurrentDictionary } from './current';
import { dictTools, EMPTY_DICTIONARY, type Dictionary } from './shared';

/**
 * Textes gardés 30 minutes dans le navigateur après le dernier écran qui les lit. Sur le serveur, aucune minuterie : elle
 * retiendrait toute la requête en mémoire pendant 30 minutes, et le site tombait après un millier de pages (27/12/2026).
 */
const GARDE_MS = isServer ? Infinity : 30 * 60_000;

/**
 * Dictionnaire dans les écrans rendus par le navigateur (espace connecté) : textes par défaut du code tout de suite,
 * remplacés par ceux de l'admin dès la réponse de l'API (une requête par session, gardée 5 minutes).
 */
export function useDictionary() {
  const q = useQuery({
    queryKey: ['content-dictionary'],
    queryFn: async () => {
      const d = await clientFetch<Dictionary>('/api/content/dictionary');
      setCurrentDictionary(d);
      return d;
    },
    staleTime: 5 * 60_000,
    gcTime: GARDE_MS,
    retry: 1,
  });
  return dictTools(q.data ?? EMPTY_DICTIONARY);
}

/** Villes proposées (liste unique de l'admin), en noms affichés et enregistrés ; liste par défaut tant que l'API répond pas. */
export function useCities(): string[] {
  return cityNames(useDictionary());
}
