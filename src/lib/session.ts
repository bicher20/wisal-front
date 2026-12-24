'use client';

import { useQuery, type QueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { clearAllAccountData, currentAccount } from './account-data';
import { ApiError, clientFetch } from './api';
import { hasLocalDraft, writeLocal } from './publish/local-draft';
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

/** Attente maximale de la réponse : un bouton « Se déconnecter » ne reste jamais bloqué. */
const LOGOUT_TIMEOUT = 15_000;

/** Efface de cet appareil ce qui appartient au compte, puis recharge l'accueil (évite la redirection de garde vers la connexion). */
function leave(account: string | null) {
  rememberSession(false);
  // Avant de quitter la page : rien ne doit rester si le rechargement échoue, ni si « Retour » la ressort de la mémoire
  clearAllAccountData();
  if (account) writeLocal(account, null);
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) window.location.reload();
  });
  window.location.assign('/');
}

/**
 * Déconnexion : l'API efface les cookies, puis cet appareil est vidé (brouillon d'annonce compris). Un 401 dit que la session
 * est déjà finie. Toute autre réponse, une panne ou un silence : rien n'est effacé et la fonction rend `false`, car les
 * cookies sont encore là ; la personne se croirait déconnectée alors que le suivant ouvrirait son compte.
 * Un bouton passe par requestLogout.
 */
export async function logout(all = false): Promise<boolean> {
  const account = currentAccount();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const silence = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('LOGOUT_TIMEOUT')), LOGOUT_TIMEOUT);
  });
  try {
    await Promise.race([clientFetch(all ? '/api/auth/logout-all' : '/api/auth/logout', { method: 'POST' }), silence]);
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 401)) return false;
  } finally {
    clearTimeout(timer);
  }
  leave(account);
  return true;
}

/** Compte supprimé : l'API a déjà fermé la session et effacé les cookies, il ne reste qu'à vider cet appareil. */
export const leaveDeletedAccount = () => leave(currentAccount());

/** Fenêtre de déconnexion (LogoutQuestion, dans Providers) : brouillon qui serait effacé, ou déconnexion qui n'a pas abouti. */
export type LogoutIssue = { all: boolean; reason: 'draft' | 'failed' };
let show: ((issue: LogoutIssue) => void) | null = null;
export function onLogoutIssue(fn: (issue: LogoutIssue) => void): () => void {
  show = fn;
  return () => {
    if (show === fn) show = null;
  };
}

/** « Se déconnecter » : confirmation si un brouillon d'annonce commencé serait effacé ; échec annoncé, avec un nouvel essai. */
export async function requestLogout(all = false) {
  const account = currentAccount();
  if (show && account && hasLocalDraft(account)) return show({ all, reason: 'draft' });
  if (!(await logout(all))) show?.({ all, reason: 'failed' });
}
