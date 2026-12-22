import { ct } from '@/lib/content/current';
import { env } from './env';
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

// ---------------------------------------------------------------- Navigateur (cookies httpOnly + jeton CSRF)

let csrfToken: string | undefined;

async function csrf(): Promise<string> {
  if (csrfToken) return csrfToken;
  const res = await parse<{ csrfToken: string }>(await fetch(`${env.NEXT_PUBLIC_API_URL}/api/auth/csrf`, { credentials: 'include' }));
  csrfToken = res.csrfToken;
  return csrfToken;
}

export async function clientFetch<T>(path: string, init: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const method = init.method ?? (init.body || init.form ? 'POST' : 'GET');
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (method !== 'GET') headers['X-CSRF-Token'] = await csrf();
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  // Mesure d'audience : page d'où part l'action (rattache la conversion comptée par l'API à cette page)
  if (method !== 'GET' && typeof location !== 'undefined') headers['X-Wisal-Page'] = `${location.pathname}${location.search}`.slice(0, 500);
  const doFetch = () =>
    fetch(`${env.NEXT_PUBLIC_API_URL}${path}`, {
      method,
      credentials: 'include',
      headers,
      body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
    });
  let res = await doFetch();
  // Jeton d'accès expiré (15 min) : renouvellement automatique puis nouvel essai
  if (res.status === 401 && path !== '/api/auth/refresh') {
    const refreshed = await fetch(`${env.NEXT_PUBLIC_API_URL}/api/auth/refresh`, { method: 'POST', credentials: 'include', headers: { 'X-CSRF-Token': await csrf() } });
    if (refreshed.ok) res = await doFetch();
  }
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
