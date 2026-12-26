import { KINDS, SANS_REPERE, STEPS, type ItemInput, type Kind, type Mark, type Reperes, type Step } from './types';

/**
 * Projet en cours de création, gardé dans l'onglet seulement (sessionStorage) : il survit à l'inscription ou à la connexion,
 * puis disparaît à la création, à la déconnexion ou à la fermeture de l'onglet. Un brouillon commencé avec un compte ne
 * se rouvre pas dans un autre ; commencé sans compte (`compte: null`), rien ne dit qu'il est à la personne connectée ensuite :
 * l'écran lui demande de le reprendre ou de l'effacer.
 */
export type Brouillon = { compte: string | null; ecran: 1 | 2 | 3; kind: Kind | null; reperes: Reperes; marques: Partial<Record<Step, Mark>>; items: ItemInput[] };
export const BROUILLON_VIDE: Brouillon = { compte: null, ecran: 1, kind: null, reperes: SANS_REPERE, marques: {}, items: [] };
const CLE = 'wisal-projet-brouillon';

export function lireBrouillon(compte: string | null): Brouillon | null {
  try {
    const b = JSON.parse(sessionStorage.getItem(CLE) ?? 'null') as Partial<Brouillon> | null;
    if (!b || (b.compte && b.compte !== compte)) return null;
    const kind = KINDS.find((k) => k === b.kind) ?? null;
    return {
      compte: b.compte ?? null,
      ecran: kind && (b.ecran === 2 || b.ecran === 3) ? b.ecran : 1,
      kind,
      reperes: Object.fromEntries(Object.keys(SANS_REPERE).map((k) => [k, typeof b.reperes?.[k as keyof Reperes] === 'string' ? b.reperes[k as keyof Reperes] : ''])) as Reperes,
      marques: Object.fromEntries(Object.entries(b.marques ?? {}).filter(([k, v]) => STEPS.includes(k as Step) && (v === 'done' || v === 'skipped'))),
      items: Array.isArray(b.items) ? b.items : [],
    };
  } catch {
    return null;
  }
}

export function garderBrouillon(b: Brouillon | null) {
  try {
    if (b) sessionStorage.setItem(CLE, JSON.stringify(b));
    else sessionStorage.removeItem(CLE);
  } catch {
    // stockage refusé : le brouillon vit le temps de l'écran
  }
}
