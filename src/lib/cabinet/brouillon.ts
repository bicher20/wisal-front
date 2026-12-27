import { KINDS, MARKS, SANS_REPERE, STEPS, type ItemInput, type Kind, type Mark, type Reperes, type Step } from './types';

/**
 * Projets en cours de création, gardés dans l'onglet seulement (sessionStorage) : ils survivent à l'inscription ou à la connexion, puis
 * disparaissent à la création, à la déconnexion ou à la fermeture de l'onglet. Un brouillon par compte ET par type de projet : aucune valeur
 * d'un type ne passe dans un autre, et plusieurs brouillons avancent en parallèle. Commencé sans compte (`compte: null`), rien ne dit qu'il est
 * à la personne connectée ensuite : l'écran lui demande de le reprendre ou de l'effacer.
 */
export type Brouillon = { compte: string | null; ecran: 1 | 2 | 3; kind: Kind | null; reperes: Reperes; marques: Partial<Record<Step, Mark>>; items: ItemInput[]; /** Dernière saisie (ms). */ modifie?: number };
export type BrouillonGarde = Brouillon & { kind: Kind };
export const BROUILLON_VIDE: Brouillon = { compte: null, ecran: 1, kind: null, reperes: SANS_REPERE, marques: {}, items: [] };
const CLE = 'wisal-projet-brouillons';
/** Jusqu'au 27/12/2026 : un seul brouillon, tous types confondus. Un onglet resté ouvert peut encore en avoir un. */
const ANCIENNE = 'wisal-projet-brouillon';

function relire(b: Partial<Brouillon> | null): BrouillonGarde | null {
  const kind = KINDS.find((k) => k === b?.kind);
  if (!b || !kind) return null;
  return {
    compte: typeof b.compte === 'string' ? b.compte : null,
    ecran: b.ecran === 3 ? 3 : 2,
    kind,
    reperes: Object.fromEntries(Object.keys(SANS_REPERE).map((k) => [k, typeof b.reperes?.[k as keyof Reperes] === 'string' ? b.reperes[k as keyof Reperes] : ''])) as Reperes,
    marques: Object.fromEntries(Object.entries(b.marques ?? {}).filter(([k, v]) => STEPS.includes(k as Step) && MARKS.includes(v as Mark))),
    items: Array.isArray(b.items) ? b.items : [],
    modifie: typeof b.modifie === 'number' ? b.modifie : 0,
  };
}

function tous(): BrouillonGarde[] {
  try {
    const lus = JSON.parse(sessionStorage.getItem(CLE) ?? '[]') as unknown;
    const ancien = JSON.parse(sessionStorage.getItem(ANCIENNE) ?? 'null') as Partial<Brouillon> | null;
    const bons = (Array.isArray(lus) ? (lus as Partial<Brouillon>[]) : []).map(relire).filter((b) => b !== null);
    const repris = relire(ancien);
    return repris && !bons.some((b) => meme(b, repris)) ? [...bons, repris] : bons;
  } catch {
    return [];
  }
}
const meme = (a: Pick<Brouillon, 'compte' | 'kind'>, b: Pick<Brouillon, 'compte' | 'kind'>) => a.compte === b.compte && a.kind === b.kind;

function ecrire(liste: BrouillonGarde[]) {
  try {
    sessionStorage.removeItem(ANCIENNE);
    if (liste.length) sessionStorage.setItem(CLE, JSON.stringify(liste));
    else sessionStorage.removeItem(CLE);
  } catch {
    // stockage refusé : le brouillon vit le temps de l'écran
  }
}

/** Brouillons de ce compte, ou ceux du visiteur (`null`), du plus récent au plus ancien. Ceux d'un autre compte ne sont jamais rendus. */
export const lireBrouillons = (compte: string | null) => tous().filter((b) => b.compte === compte).sort((a, b) => (b.modifie ?? 0) - (a.modifie ?? 0));
/** La personne a-t-elle dit autre chose que le type ? Sinon, il n'y a rien à reprendre. */
export const commence = (b: Brouillon) => b.ecran === 3 || b.items.length > 0 || Object.keys(b.marques).length > 0 || Object.values(b.reperes).some((v) => v.trim() !== '');

/** Garde ce brouillon à la place de celui du même compte et du même type. Sans type choisi, il n'y a rien à garder. */
export function garderBrouillon(b: Brouillon) {
  if (b.kind) ecrire([...tous().filter((x) => !meme(x, b)), { ...b, kind: b.kind, modifie: Date.now() }]);
}
export const effacerBrouillon = (b: Pick<Brouillon, 'compte' | 'kind'>) => ecrire(tous().filter((x) => !meme(x, b)));
/** Le visiteur s'est connecté et reconnaît ses brouillons : ils passent à son compte. Même type des deux côtés : le plus récent reste. */
export function adopterBrouillons(compte: string) {
  const [siens, autres] = [tous().filter((b) => b.compte === null || b.compte === compte), tous().filter((b) => b.compte !== null && b.compte !== compte)];
  const recents = siens.sort((a, b) => (b.modifie ?? 0) - (a.modifie ?? 0)).filter((b, i, l) => l.findIndex((x) => x.kind === b.kind) === i);
  ecrire([...autres, ...recents.map((b) => ({ ...b, compte }))]);
}
export const effacerSansCompte = () => ecrire(tous().filter((b) => b.compte !== null));
/** Déconnexion : plus rien dans cet onglet. */
export const oublierBrouillons = () => ecrire([]);
