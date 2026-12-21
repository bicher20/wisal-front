'use client';

import { ct } from '@/lib/content/current';
import { ApiError } from '../api';
import { env } from '../env';
import { onApiSuccess } from '../stats/auto';

/**
 * Appels Supply depuis le navigateur : mêmes règles que clientFetch (cookies httpOnly, jeton CSRF,
 * renouvellement de session) + jeton de panier visiteur dans l'en-tête X-Cart-Token.
 * Le jeton n'est jamais placé dans l'URL ; l'API n'en garde que l'empreinte.
 */
const TOKEN_KEY = 'wisal-supply-cart';

export function getCartToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}
export function setCartToken(t: string | null) {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* navigation privée : panier limité à l'onglet */
  }
}

let csrfToken: string | undefined;
async function csrf(): Promise<string> {
  if (csrfToken) return csrfToken;
  const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/api/auth/csrf`, { credentials: 'include' });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.csrfToken) throw new ApiError(res.status, 'CSRF', ct('site.commun.connexion_serveur_impossible_court', 'Connexion au serveur impossible. Réessayez.'));
  csrfToken = body.csrfToken as string;
  return csrfToken;
}

async function parse<T>(res: Response): Promise<T> {
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body?.code ?? 'ERROR', body?.message ?? ct('site.commun.erreur_generique', 'Une erreur est survenue. Réessayez.'), body?.details);
  return body as T;
}

export async function supplyFetch<T>(path: string, init: { method?: string; body?: unknown; query?: Record<string, string | undefined> } = {}): Promise<T> {
  const method = init.method ?? (init.body !== undefined ? 'POST' : 'GET');
  const url = new URL(`${env.NEXT_PUBLIC_API_URL}${path}`);
  for (const [k, v] of Object.entries(init.query ?? {})) if (v) url.searchParams.set(k, v);
  const run = async () => {
    const headers: Record<string, string> = { Accept: 'application/json' };
    const token = getCartToken();
    if (token) headers['X-Cart-Token'] = token;
    if (method !== 'GET') headers['X-CSRF-Token'] = await csrf();
    if (method !== 'GET' && typeof location !== 'undefined') headers['X-Wisal-Page'] = `${location.pathname}${location.search}`.slice(0, 500);
    if (init.body !== undefined) headers['Content-Type'] = 'application/json';
    return fetch(url, { method, credentials: 'include', headers, body: init.body !== undefined ? JSON.stringify(init.body) : undefined });
  };
  let res = await run();
  if (res.status === 401) {
    const refreshed = await fetch(`${env.NEXT_PUBLIC_API_URL}/api/auth/refresh`, { method: 'POST', credentials: 'include', headers: { 'X-CSRF-Token': await csrf() } });
    if (refreshed.ok) res = await run();
  }
  if (res.status === 403) {
    // Jeton CSRF périmé (nouvelle session) : un seul nouvel essai avec un jeton frais
    const body = await res.clone().json().catch(() => null);
    if (body?.code === 'CSRF_INVALID') {
      csrfToken = undefined;
      res = await run();
    }
  }
  const out = await parse<T>(res);
  onApiSuccess(method, path, init.body, out);
  return out;
}

/** Envoie le formulaire signé vers la page de paiement de la banque (CMI) : le navigateur quitte le site. */
/** Formulaire signé vers la page du CMI (implémentation commune du site). */
export { submitPaymentForm } from '../payments';

/** Email de la commande gardé le temps de l'onglet, pour afficher la confirmation et le statut du paiement sans compte. */
export function rememberOrderEmail(key: string, email: string) {
  try {
    sessionStorage.setItem(`wisal-supply:${key}`, email);
  } catch {
    /* ignoré */
  }
}
export function recallOrderEmail(key: string): string | null {
  try {
    return sessionStorage.getItem(`wisal-supply:${key}`);
  } catch {
    return null;
  }
}
