'use client';

import { useQuery } from '@tanstack/react-query';
import { clientFetch } from '../api';
import { env } from '../env';
import type { ProviderConfig } from './types';

/** Configuration hors ligne : API injoignable → carte hébergée (jamais de carte Google sans l'accord de l'API). */
export const OFFLINE_CONFIG: ProviderConfig = {
  map: 'selfhosted',
  geocoder: 'none',
  google: null,
  // rien-en-dur: mention d'attribution exigée par la licence des fonds de carte (texte imposé)
  selfhosted: { tilesUrl: null, attribution: '© OpenStreetMap contributors · Protomaps' },
  month: '',
};

export async function fetchProviderConfig(): Promise<ProviderConfig> {
  try {
    const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/api/geo/provider`, { credentials: 'include', headers: { Accept: 'application/json' } });
    if (!res.ok) return OFFLINE_CONFIG;
    return (await res.json()) as ProviderConfig;
  } catch {
    return OFFLINE_CONFIG;
  }
}

/** Fournisseur de carte choisi à l'exécution par l'API (Google tant que le quota gratuit le permet). */
export function useProviderConfig() {
  return useQuery({ queryKey: ['geo', 'provider'], queryFn: fetchProviderConfig, staleTime: 5 * 60_000, retry: false });
}

/** Carte effectivement utilisable : Google seulement si l'API fournit une clé navigateur. */
export function resolveMapKind(c: ProviderConfig): 'google' | 'selfhosted' {
  return c.map === 'google' && c.google?.browserKey ? 'google' : 'selfhosted';
}

/**
 * Dossier du serveur de tuiles (il contient style.json) : variable du site d'abord, sinon adresse annoncée par l'API.
 * L'exploitation documente l'adresse de l'archive (TILES_PUBLIC_URL=https://tiles.<domaine>/current.pmtiles) : le nom du
 * fichier est retiré ; l'adresse du dossier seul convient aussi (A05-2). Tolérés : préfixe pmtiles://, barre en trop, style.json.
 */
export function tilesBase(c: ProviderConfig): string | null {
  const url = env.NEXT_PUBLIC_TILES_URL ?? c.selfhosted.tilesUrl;
  return url ? url.replace(/^pmtiles:\/\//i, '').replace(/([^/:])\/+[^/?#]+\.(?:pmtiles|json)\/*(?:[?#].*)?$/i, '$1') : null;
}

/** Signale un chargement de carte Google (compteur du quota gratuit « Dynamic Maps »). Sans effet sur l'affichage. */
export function reportGoogleMapLoad() {
  clientFetch('/api/geo/usage', { body: { sku: 'dynamic_maps' } }).catch(() => undefined);
}
