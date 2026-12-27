import { env } from '../env';
import type { ProviderConfig } from './types';

/** Choix de la carte, sans React : lu par le serveur (faut-il réserver sa place ?) et par le navigateur. */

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

/** Une carte peut s'afficher : une clé Google, ou un serveur de tuiles. */
export const carteConfiguree = (c: ProviderConfig): boolean => resolveMapKind(c) === 'google' || tilesBase(c) !== null;
