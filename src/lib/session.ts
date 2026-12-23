'use client';

import { useQuery, type QueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { clearAllAccountData } from './account-data';
import { ApiError, clientFetch } from './api';
import { SESSION_HINT_KEY } from './session-hint';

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
  organizations?: { id: string; name: string; type: string; role: string; verificationStatus?: 'pending' | 'approved' | 'rejected' }[];
  /** #59 : conditions d'utilisation à (ré)accepter avant d'utiliser l'espace. */
  termsRequired?: boolean;
  termsAcceptedAt?: string | null;
};

/** Utilisateur connecté (null si visiteur). Les cookies de session sont httpOnly : seul l'API sait qui est connecté. */
const noop = () => () => {};
/** false pendant le rendu serveur et l'hydratation, true ensuite (évite les écarts serveur/navigateur). */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

/** Indice « session probablement ouverte » lu avant le premier affichage (src/lib/session-hint.ts). */
function rememberSession(on: boolean) {
  try {
    if (on) localStorage.setItem(SESSION_HINT_KEY, '1');
    else localStorage.removeItem(SESSION_HINT_KEY);
  } catch {
    // stockage indisponible (navigation privée stricte) : simple indice, sans conséquence
  }
}

export function useMe() {
  const hydrated = useHydrated();
  const q = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        const me = await clientFetch<Me>('/api/auth/me');
        rememberSession(true);
        return me;
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          rememberSession(false);
          return null;
        }
        throw e;
      }
    },
  });
  if (!hydrated) return { ...q, data: undefined, isPending: true as const };
  // Relue après une panne (retour du réseau) : toujours « en erreur », pas « en cours de lecture ». Sinon les formulaires
  // ouverts sans compte seraient remplacés par un squelette, et la saisie perdue.
  if (q.isPending && q.isFetched) return { ...q, isPending: false as const, isError: true as const };
  return q;
}

/** Session finie : l'écran repasse en visiteur, les données du compte sont effacées (watchAccount) ; l'espace renvoie alors vers la connexion, avec retour ici. */
export function forgetSession(client: QueryClient) {
  if (!client.getQueryData(['me'])) return;
  rememberSession(false);
  client.setQueryData(['me'], null);
}

export function loginHref(next: string) {
  return `/connexion?suite=${encodeURIComponent(next)}`;
}

/**
 * Adresse de retour complète (chemin + paramètres) : un lien prérempli (ex. `?ville=` du bloc « Étapes suivantes »)
 * doit survivre à la connexion. `search` : `useSearchParams().toString()`, sans « ? ».
 */
export function pathWithSearch(pathname: string, search: string) {
  return search ? `${pathname}?${search}` : pathname;
}

/**
 * Lien « Se connecter » de l'en-tête : revient à la page consultée après connexion (Amazon, Leboncoin),
 * sauf depuis l'accueil et les pages de connexion elles-mêmes.
 */
export function loginHrefFrom(pathname: string | null | undefined) {
  if (!pathname || pathname === '/' || /^\/(connexion|inscription|mot-de-passe-oublie)(\/|\?|$)/.test(pathname)) return '/connexion';
  return loginHref(pathname);
}

/**
 * Déconnexion depuis n'importe quel écran (menu du compte, menu mobile, espace) : l'API efface les cookies, puis
 * rechargement complet vers l'accueil, qui vide les caches en mémoire et évite la redirection de garde vers la connexion.
 */
export async function logout(all = false) {
  await clientFetch(all ? '/api/auth/logout-all' : '/api/auth/logout', { method: 'POST' }).catch(() => undefined);
  rememberSession(false);
  // Avant de quitter la page : rien ne doit rester si le rechargement échoue, ni si « Retour » la ressort de la mémoire
  clearAllAccountData();
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) window.location.reload();
  });
  window.location.assign('/');
}
