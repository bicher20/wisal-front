import { ct } from '@/lib/content/current';
import { env } from './env';
import { acceptsKeys, fetchWithSession } from './session-refresh';
import { onApiSuccess } from './stats/auto';

/** Erreur renvoyée par l'API Wisal : toujours { code, message, details? }, message en français. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const serverBase = () => env.API_INTERNAL_URL ?? env.NEXT_PUBLIC_API_URL;

async function parse<T>(res: Response): Promise<T> {
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body?.code ?? 'ERROR', body?.message ?? ct('site.commun.erreur_generique', 'Une erreur est survenue. Réessayez.'), body?.details);
  return body as T;
}

/** Lecture publique côté serveur (pages rendues pour Google et les IA). */
export async function serverGet<T>(path: string, init?: { query?: Record<string, string | number | boolean | undefined> }): Promise<T> {
  const url = new URL(path, serverBase());
  for (const [k, v] of Object.entries(init?.query ?? {})) if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
  // Délai court : une API lente ou injoignable ne doit pas bloquer le rendu (ni le build en CI)
  const headers: Record<string, string> = { Accept: 'application/json' };
  // Jeton interne (serveur uniquement, jamais NEXT_PUBLIC_) : nos rendus serveur échappent à la limite par IP de l'API
  const internal = process.env.API_INTERNAL_TOKEN;
  if (internal && typeof window === 'undefined') headers['X-Wisal-Internal'] = internal;
  return parse<T>(await fetch(url, { headers, signal: AbortSignal.timeout(8000) }));
}

/**
 * Vrai si l'API n'a pas pu répondre (réseau, délai dépassé, erreur 5xx, limite de requêtes 429 ou délai 408), par
 * opposition à une réponse métier (404…) : la page affiche alors son état « momentanément indisponible » (parcours-07).
 */
export function isApiUnavailable(err: unknown): boolean {
  return !(err instanceof ApiError) || err.status >= 500 || err.status === 429 || err.status === 408;
}

/**
 * Vrai si l'API refuse les filtres de l'adresse (/immo?page=abc, lien tronqué) : la liste est rendue vide, comme pour une
 * recherche sans résultat, et non comme une panne ni une page d'erreur (A05-6).
 */
export function isInvalidQuery(err: unknown): boolean {
  return err instanceof ApiError && err.status === 400;
}

/**
 * Durée de cache d'une liste rendue pendant une panne (`unavailable: true`) : quelques secondes, exclue du pré-rendu,
 * et jamais resservie au-delà, pour que « Réessayer » relise vraiment l'API.
 */
export const OUTAGE_LIFE = { stale: 30, revalidate: 1, expire: 5 };

/**
 * Valeur de repli d'un élément commun à toutes les pages (coordonnées, menus, textes, compteurs) quand l'API ne répond pas. Elle peut être
 * pré-rendue pendant la construction de l'image, où l'API est absente : relue dès la première visite, au lieu de rester quelques minutes
 * sans bouton WhatsApp ni compteurs après chaque mise en ligne.
 */
export const FALLBACK_LIFE = { stale: 30, revalidate: 5, expire: 3600 };

// ---------------------------------------------------------------- Navigateur (cookies httpOnly + jeton CSRF)

/** Étapes de connexion et d'inscription : un 401 y dit « mauvais mot de passe » ou « code expiré », pas « session à renouveler ». */
const SIGN_IN = /^\/api\/auth\/(refresh|login|register|verify-email|resend-verification|google|forgot-password|reset-password)(\/|$)/;

/** `key` : clé d'envoi du geste, la même s'il est recommencé après une réponse perdue ; l'API rend alors sa première réponse (routes `cleEnvoi`). */
export async function clientFetch<T>(path: string, init: { method?: string; body?: unknown; form?: FormData; signal?: AbortSignal; key?: string } = {}): Promise<T> {
  const method = init.method ?? (init.body || init.form ? 'POST' : 'GET');
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  // Mesure d'audience : page d'où part l'action (rattache la conversion comptée par l'API à cette page)
  if (method !== 'GET' && typeof location !== 'undefined') headers['X-Wisal-Page'] = `${location.pathname}${location.search}`.slice(0, 500);
  // Jeton d'accès expiré (15 min) : renouvellement automatique, partagé entre requêtes et onglets, puis nouvel essai
  const res = await fetchWithSession(
    method,
    (csrf) =>
      fetch(`${env.NEXT_PUBLIC_API_URL}${path}`, {
        method,
        credentials: 'include',
        headers: { ...headers, ...(csrf ? { 'X-CSRF-Token': csrf } : {}), ...(init.key && acceptsKeys() ? { 'Idempotency-Key': init.key } : {}) },
        body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
        ...(init.signal ? { signal: init.signal } : {}),
      }),
    { renew: !SIGN_IN.test(path) },
  );
  try {
    const out = await parse<T>(res);
    // Mesure d'audience : gestes du site (favori, panier, connexion…) après une réponse réussie
    if (typeof window !== 'undefined') onApiSuccess(method, path, init.body, out);
    return out;
  } catch (e) {
    // #62 (CORRECTIFS-A) : conditions d'utilisation à (ré)accepter avant toute écriture → écran d'acceptation, puis retour ici
    if (e instanceof ApiError && e.code === 'TERMS_REQUIRED' && typeof window !== 'undefined' && !location.pathname.startsWith('/conditions/accepter')) {
      window.location.assign(`/conditions/accepter?suite=${encodeURIComponent(location.pathname + location.search)}`);
    }
    throw e;
  }
}
