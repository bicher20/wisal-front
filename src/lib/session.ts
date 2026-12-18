'use client';

import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { ApiError, clientFetch } from './api';

export type Me = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  kind: string;
  accountType: string;
  mfaEnabled: boolean;
  credits?: number;
  organizations?: { id: string; name: string; type: string; role: string }[];
};

/** Utilisateur connecté (null si visiteur). Les cookies de session sont httpOnly : seul l'API sait qui est connecté. */
const noop = () => () => {};
/** false pendant le rendu serveur et l'hydratation, true ensuite (évite les écarts serveur/navigateur). */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function useMe() {
  const hydrated = useHydrated();
  const q = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return await clientFetch<Me>('/api/auth/me');
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) return null;
        throw e;
      }
    },
  });
  return hydrated ? q : { ...q, data: undefined, isPending: true as const };
}

export function loginHref(next: string) {
  return `/connexion?suite=${encodeURIComponent(next)}`;
}

/**
 * Lien « Se connecter » de l'en-tête : revient à la page consultée après connexion (Amazon, Leboncoin),
 * sauf depuis l'accueil et les pages de connexion elles-mêmes.
 */
export function loginHrefFrom(pathname: string | null | undefined) {
  if (!pathname || pathname === '/' || /^\/(connexion|inscription|mot-de-passe-oublie)(\/|\?|$)/.test(pathname)) return '/connexion';
  return loginHref(pathname);
}
