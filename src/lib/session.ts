'use client';

import { useQuery, type QueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { accountOf, clearAllAccountData, currentAccount, eachClient } from './account-data';
import { ApiError, clientFetch } from './api';
import { forgetInvitation, leaveInvitation } from './invitation';
import { forgetInput, keepInput } from './kept-input';
import { garderBrouillon } from './cabinet/brouillon';
import { quitterSansQuestion } from './sortie-protegee';
import { hasLocalDraft, writeLocal } from './publish/local-draft';
import { SESSION_ACCOUNT_KEY, SESSION_HINT_KEY, SESSION_LEFT_KEY } from './session-hint';

export type Me = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  kind: string;
  accountType: string;
  mfaEnabled: boolean;
  /** Praticien vérifié par l'équipe : changer son nom relance la vérification. */
  professionalVerification?: 'pending' | 'approved' | 'rejected' | null;
  credits?: number;
  organizations?: { id: string; name: string; type: string; role: string; city?: string | null; verificationStatus?: 'pending' | 'approved' | 'rejected' }[];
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

/** Indices gardés par le navigateur (src/lib/session-hint.ts) : « session probablement ouverte », et de quel compte. null : fermée. */
function rememberSession(account: string | null) {
  try {
    if (account) {
      localStorage.setItem(SESSION_HINT_KEY, '1');
      localStorage.setItem(SESSION_ACCOUNT_KEY, account);
      localStorage.removeItem(SESSION_LEFT_KEY);
    } else {
      localStorage.removeItem(SESSION_HINT_KEY);
      localStorage.removeItem(SESSION_ACCOUNT_KEY);
    }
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
        rememberSession(me.id);
        return me;
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          rememberSession(null);
          return null;
        }
        throw e;
      }
    },
  });
  // Compte jamais lu : ni visiteur ni connecté. L'écran le dit et propose « Réessayer » (V7) ; un visiteur déjà reconnu garde le sien
  const unreadable = hydrated && q.data === undefined && q.isFetched;
  if (!hydrated) return { ...q, unreadable, data: undefined, isPending: true as const };
  // Relue après une panne (retour du réseau) : toujours « en erreur », pas « en cours de lecture » : le message reste jusqu'à la réponse.
  if (q.isPending && q.isFetched) return { ...q, unreadable, isPending: false as const, isError: true as const };
  return { ...q, unreadable };
}

/** Session finie : l'écran repasse en visiteur, les données du compte sont effacées (watchAccount) ; l'espace renvoie alors vers la connexion, avec retour ici. */
export function forgetSession(client: QueryClient) {
  if (!client.getQueryData(['me'])) return;
  rememberSession(null);
  client.setQueryData(['me'], null);
}

/**
 * Suit les autres onglets : session fermée, ou autre compte connecté sans déconnexion. Le compte affiché ici est oublié tout
 * de suite, puis relu. Les indices ne sont pas touchés : ce sont ceux de l'onglet qui vient d'agir.
 */
export function followOtherTabs(client: QueryClient): () => void {
  const onStorage = (e: StorageEvent) => {
    const closed = e.key === SESSION_HINT_KEY && e.newValue === null;
    const changed = e.key === SESSION_ACCOUNT_KEY && e.newValue !== null && e.newValue !== accountOf(client);
    if (!closed && !changed) return;
    // Fermée d'elle-même : saisie gardée. Déconnexion voulue ou autre compte dans l'autre onglet : oubliée ici aussi
    if (changed) forgetInput(e.newValue!);
    else if (localStorage.getItem(SESSION_LEFT_KEY)) forgetInput();
    else keepInput(accountOf(client));
    if (accountOf(client)) leaveInvitation(window.location.pathname);
    if (client.getQueryData(['me'])) client.setQueryData(['me'], null);
    void client.invalidateQueries({ queryKey: ['me'] });
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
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

/** Efface de cet appareil ce qui appartient au compte. */
function erase(account: string | null) {
  forgetInput();
  forgetInvitation();
  garderBrouillon(null);
  try {
    localStorage.setItem(SESSION_LEFT_KEY, '1');
  } catch {
    // stockage indisponible : les autres onglets garderaient au pire une saisie, dans leur seule mémoire
  }
  rememberSession(null);
  // Avant de quitter la page : rien ne doit rester si le rechargement échoue, ni si « Retour » la ressort de la mémoire
  clearAllAccountData();
  if (account) writeLocal(account, null);
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) window.location.reload();
  });
}
/** Efface, puis recharge l'accueil (évite la redirection de garde vers la connexion), ou `to` : la page de connexion pour changer de compte. */
function leave(account: string | null, to = '/') {
  erase(account);
  quitterSansQuestion();
  window.location.assign(to);
}

/**
 * `done` : déconnecté, la page est rechargée. `failed` : rien n'a changé. `others` : « tous les appareils » demandé avec une
 * session déjà finie ; cet appareil est vidé, mais l'API n'a pas pu fermer les autres et la personne doit le savoir.
 */
export type LogoutResult = 'done' | 'failed' | 'others';

/**
 * Déconnexion : l'API efface les cookies, puis cet appareil est vidé (brouillon d'annonce compris). Un 401 dit que la session
 * est déjà finie. Toute autre réponse, une panne ou un silence : rien n'est effacé et la fonction rend `failed`, car les
 * cookies sont encore là ; la personne se croirait déconnectée alors que le suivant ouvrirait son compte.
 * Un bouton passe par requestLogout.
 */
export async function logout(all = false, to = '/'): Promise<LogoutResult> {
  const account = currentAccount();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const silence = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('LOGOUT_TIMEOUT')), LOGOUT_TIMEOUT);
  });
  try {
    await Promise.race([clientFetch(all ? '/api/auth/logout-all' : '/api/auth/logout', { method: 'POST' }), silence]);
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 401)) return 'failed';
    if (all) {
      erase(account);
      eachClient(forgetSession);
      return 'others';
    }
  } finally {
    clearTimeout(timer);
  }
  leave(account, to);
  return 'done';
}

/** Compte supprimé : l'API a déjà fermé la session et effacé les cookies, il ne reste qu'à vider cet appareil. */
export const leaveDeletedAccount = () => leave(currentAccount());

/** Fenêtre de déconnexion (LogoutQuestion, dans Providers) : brouillon qui serait effacé, déconnexion qui n'a pas abouti, autres appareils pas fermés. */
export type LogoutIssue = { all: boolean; reason: 'draft' | 'failed' | 'others'; /** Page ouverte une fois déconnecté (accueil sinon). */ to?: string };
let show: ((issue: LogoutIssue) => void) | null = null;
export function onLogoutIssue(fn: (issue: LogoutIssue) => void): () => void {
  show = fn;
  return () => {
    if (show === fn) show = null;
  };
}

/** « Se déconnecter » : confirmation si un brouillon d'annonce commencé serait effacé ; échec annoncé, avec un nouvel essai. */
export async function requestLogout(all = false, to?: string) {
  const account = currentAccount();
  const next = to ? { to } : {};
  if (show && account && hasLocalDraft(account)) return show({ all, reason: 'draft', ...next });
  const reason = await logout(all, to);
  if (reason !== 'done') show?.({ all, reason, ...next });
}

/** Une session est-elle probablement ouverte dans ce navigateur ? Simple indice, avant la réponse de l'API. */
export function sessionHinted(): boolean {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}
