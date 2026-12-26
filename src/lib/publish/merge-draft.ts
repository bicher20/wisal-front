import { EMPTY_DRAFT, type Draft } from './form';

/**
 * Champs qui n'ont de sens qu'ensemble : jamais la ville d'une version et le repère de l'autre, ni un prix sans son unité.
 * Tous les autres champs du brouillon sont comparés un par un ; les caractéristiques, une par une aussi.
 */
const TOGETHER = {
  position: ['city', 'lat', 'lng', 'placeId', 'locationConfirmed'],
  transaction: ['transaction', 'price', 'priceUnit'],
} as const satisfies Record<string, readonly (keyof Draft)[]>;
export type Unit = keyof typeof TOGETHER | Exclude<keyof Draft, 'flags' | 'publishAs' | (typeof TOGETHER)[keyof typeof TOGETHER][number]>;
/** Champ changé des deux côtés. `base` : la version que la personne avait sous les yeux. */
export type Conflict = { unit: Unit; base: Partial<Draft>; mine: Partial<Draft>; saved: Partial<Draft> };

const grouped = new Set<string>(Object.values(TOGETHER).flat());
const UNITS: [Unit, readonly (keyof Draft)[]][] = [
  ...(Object.entries(TOGETHER) as [Unit, readonly (keyof Draft)[]][]),
  ...(Object.keys(EMPTY_DRAFT) as (keyof Draft)[]).filter((k) => k !== 'flags' && !grouped.has(k)).map((k): [Unit, readonly (keyof Draft)[]] => [k as Unit, [k]]),
];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Brouillon retrouvé après une session expirée, posé sur la version relue. `base` : version lue avant la saisie. Seul ce que la
 * personne a changé revient ; changé aussi côté Wisal : la version enregistrée reste, et l'autre est rendue dans `conflicts`.
 */
export function mergeDraft(base: Draft, mine: Draft, saved: Draft): { draft: Draft; conflicts: Conflict[] } {
  let draft: Draft = { ...saved, flags: { ...saved.flags } };
  const conflicts: Conflict[] = [];
  for (const [unit, keys] of UNITS) {
    const pick = (d: Draft) => Object.fromEntries(keys.map((k) => [k, d[k]])) as Partial<Draft>;
    const [b, m, s] = [pick(base), pick(mine), pick(saved)];
    if (same(m, b) || same(m, s)) continue;
    if (same(s, b)) draft = { ...draft, ...m };
    else conflicts.push({ unit, base: b, mine: m, saved: s });
  }
  // Oui ou non : changé des deux côtés, c'est forcément la même réponse. Jamais répondu vaut non.
  for (const k of Object.keys(mine.flags)) if (!!mine.flags[k] !== !!base.flags[k]) draft.flags[k] = mine.flags[k]!;
  return { draft, conflicts };
}
