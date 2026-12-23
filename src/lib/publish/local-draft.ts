import type { Draft } from './form';

/**
 * Brouillon d'annonce gardé sur l'appareil tant que l'annonce n'existe pas côté Wisal. Propre à chaque compte (il contient
 * l'adresse privée du bien), il survit à une session coupée et disparaît à la déconnexion volontaire (ordinateur partagé).
 */
const LOCAL_KEY = 'wisal:publier:brouillon';
const localKey = (account: string) => `${LOCAL_KEY}:${account}`;

export function readLocal(account: string): { draft: Partial<Draft>; step: number } | null {
  try {
    // Ancien brouillon commun à tous les comptes : propriétaire inconnu, effacé sans être lu
    window.localStorage.removeItem(LOCAL_KEY);
    const raw = window.localStorage.getItem(localKey(account));
    if (!raw) return null;
    const v = JSON.parse(raw) as { draft: Partial<Draft>; step: number };
    return { draft: v.draft ?? {}, step: Math.min(Math.max(0, v.step | 0), 2) };
  } catch {
    return null;
  }
}
export function writeLocal(account: string, v: { draft: Draft; step: number } | null) {
  try {
    if (v) window.localStorage.setItem(localKey(account), JSON.stringify(v));
    else window.localStorage.removeItem(localKey(account));
  } catch {
    /* stockage indisponible (navigation privée) : le brouillon reste en mémoire */
  }
}

/** Champs posés par le formulaire lui-même : seuls, ils ne font pas un brouillon à perdre. */
const PRESET = new Set(['priceUnit', 'publishAs']);
const filled = (v: unknown): boolean => (typeof v === 'object' && v !== null ? Object.values(v).some(filled) : typeof v === 'number' || (typeof v === 'string' ? v.trim() !== '' : v === true));

/** Vrai si la personne a commencé à remplir une annonce (ouvrir le formulaire ne suffit pas). */
export const hasLocalDraft = (account: string) => Object.entries(readLocal(account)?.draft ?? {}).some(([k, v]) => !PRESET.has(k) && filled(v));
