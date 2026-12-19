import { ct } from '@/lib/content/current';
import { env } from '../env';
import type { AddressSuggestion, GeoLang, GeocodingResult, LatLng, PlaceDetails } from './types';

export type Result<T> = { status: 'ok'; data: T } | { status: 'unavailable'; message: string } | { status: 'error'; message: string };
export type GeoResponse = { status: 'ok'; items: AddressSuggestion[]; attribution?: string } | { status: 'unavailable'; message: string } | { status: 'error'; message: string };

const UNAVAILABLE = () => ct('site.commun.recherche_adresse_indisponible', 'La recherche d’adresse est indisponible : placez le repère directement sur la carte.');

async function get<T>(path: string, params: Record<string, string | number | undefined>, signal?: AbortSignal): Promise<Result<T>> {
  const url = new URL(path, env.NEXT_PUBLIC_API_URL);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
  let res: Response;
  try {
    res = await fetch(url, { signal, headers: { Accept: 'application/json' }, credentials: 'include' });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    return { status: 'unavailable', message: UNAVAILABLE() };
  }
  const body = (await res.json().catch(() => null)) as (T & { message?: string }) | null;
  if (res.ok && body) return { status: 'ok', data: body };
  if (res.status === 503 || res.status === 429) return { status: 'unavailable', message: body?.message ?? UNAVAILABLE() };
  return { status: 'error', message: body?.message ?? ct('site.commun.recherche_impossible', 'Recherche impossible.') };
}

/** Jeton de session d'autocomplétion Google : relie les frappes et le choix final (facturation par session). */
export function newSessionToken(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Autocomplétion d'adresse : Google tant que le quota gratuit le permet, sinon Photon (décidé par l'API). */
export async function searchAddresses(q: string, opts: { city?: string | null; lang?: GeoLang; near?: LatLng | null; sessionToken?: string; signal?: AbortSignal }): Promise<GeoResponse> {
  const r = await get<{ items: AddressSuggestion[]; attribution?: string }>(
    '/api/geo/autocomplete',
    { q, city: opts.city ?? undefined, lang: opts.lang, limit: 6, lat: opts.near?.lat, lng: opts.near?.lng, sessionToken: opts.sessionToken },
    opts.signal,
  );
  return r.status === 'ok' ? { status: 'ok', items: r.data.items ?? [], ...(r.data.attribution ? { attribution: r.data.attribution } : {}) } : r;
}

/** Détail d'un lieu Google choisi dans la liste (termine la session d'autocomplétion). */
export function placeDetails(placeId: string, opts: { lang?: GeoLang; sessionToken?: string; signal?: AbortSignal } = {}) {
  return get<PlaceDetails>(`/api/geo/place/${encodeURIComponent(placeId)}`, { lang: opts.lang, sessionToken: opts.sessionToken }, opts.signal);
}

/** Adresse la plus proche d'une position (après placement manuel du repère) : simple suggestion. */
export async function reverseGeocode(p: LatLng, opts: { lang?: GeoLang; signal?: AbortSignal } = {}) {
  const r = await get<{ items: GeocodingResult[] }>('/api/geo/reverse', { lat: p.lat.toFixed(6), lng: p.lng.toFixed(6), lang: opts.lang }, opts.signal);
  return r.status === 'ok' ? { status: 'ok' as const, items: r.data.items ?? [] } : r;
}
