import { EMPTY_DICTIONARY, fill, fillRappel, keepSpaces, type Dictionary, type Msg } from './shared';

/**
 * Dictionnaire courant pour le code hors composant (fonctions de mise en forme, messages des envois de fichiers,
 * validations des formulaires) : mis à jour par `dict()` côté serveur et par `useDictionary()` dans le navigateur.
 * Le dictionnaire est le même pour tous les visiteurs (textes de l'équipe Wisal, aucune donnée personnelle).
 * Tant qu'il n'est pas arrivé, `ct()` rend le texte du code (même repli que `t()`).
 */
let current: Dictionary = EMPTY_DICTIONARY;

export function setCurrentDictionary(d: Dictionary) {
  current = d;
}

/** Texte du dictionnaire courant (clé déclarée dans le registre de l'API, texte du code en repli). */
export function ct(key: string, fallback: string, vars?: Record<string, string | number>): string {
  return fillRappel(fill(current.texts[key] ? keepSpaces(current.texts[key], fallback) : fallback, vars), current);
}

/** Texte déclaré par msg(), lu dans le dictionnaire courant. */
export function cm(m: Msg, vars?: Record<string, string | number>): string {
  return ct(m.key, m.fallback, vars);
}

/** Libellé d'une valeur de liste (statut, option) dans le dictionnaire courant. */
export function clabel(key: string, value: string, fallback: string): string {
  return current.lists[key]?.find((i) => i.value === value)?.label || fallback;
}

/**
 * Table du code lue à travers le dictionnaire courant (proxy) : chaque accès `TABLE[valeur]` (et Object.entries…) rend
 * la valeur transformée par `map` (libellé de l'admin), la table du code restant le repli. Les écrans existants gardent
 * leurs accès ; aucune copie figée au chargement du module.
 */
/** Clé d'une entrée de la table (pour un tableau : un indice, jamais « length »). */
const own = (target: object, k: string | symbol) =>
  typeof k === 'string' && Object.prototype.hasOwnProperty.call(target, k) && (!Array.isArray(target) || /^\d+$/.test(k));

export function dictMap<T extends object>(base: T, map: (k: string, v: T[keyof T]) => T[keyof T]): T {
  return new Proxy(base, {
    get(target, k, receiver) {
      if (own(target, k)) return map(k as string, Reflect.get(target, k, receiver) as T[keyof T]);
      return Reflect.get(target, k, receiver);
    },
    getOwnPropertyDescriptor(target, k) {
      const d = Reflect.getOwnPropertyDescriptor(target, k);
      if (d && own(target, k) && 'value' in d) return { ...d, value: map(k as string, d.value as T[keyof T]) };
      return d;
    },
  });
}

/** { valeur: libellé } lu dans la liste `key` du dictionnaire (libellés modifiables dans l'admin). */
export const dictRecord = <T extends Record<string, string>>(key: string, base: T): T => dictMap(base, (k, v) => clabel(key, k, v as string) as T[keyof T]);

/** { valeur: { label, … } } : le libellé (et l'aide `hint`, si la liste a des descriptions) viennent du dictionnaire. */
export const dictLabels = <T extends Record<string, { label: string; hint?: string }>>(key: string, base: T): T =>
  dictMap(base, (k, v) => {
    const o = v as { label: string; hint?: string };
    const desc = current.lists[key]?.find((i) => i.value === k)?.description;
    return { ...o, label: clabel(key, k, o.label), ...(o.hint !== undefined ? { hint: desc || o.hint } : {}) } as T[keyof T];
  });

/** Tableau du code (étapes, cases à cocher) lu à travers le dictionnaire courant, élément par élément. */
export function dictArray<E>(base: readonly E[], map: (e: E) => E): E[] {
  return dictMap(base as E[], (_k, v) => map(v as E) as E[][keyof E[]]);
}

/** Valeur proposée (liste « hideable » : l'équipe peut masquer une option ; dictionnaire absent → tout est proposé). */
export function cvisible(key: string, value: string): boolean {
  const l = current.lists[key];
  return !l?.length || l.some((i) => i.value === value);
}

/** Description (aide) d'une valeur de liste dans le dictionnaire courant. */
export function cdescription(key: string, value: string, fallback: string): string {
  return current.lists[key]?.find((i) => i.value === value)?.description || fallback;
}

/** Ordre de l'admin pour une liste (valeurs inconnues de l'admin à la fin, dans l'ordre du code). */
export function corder<E>(key: string, items: E[], value: (e: E) => string): E[] {
  const l = current.lists[key];
  if (!l?.length) return items;
  const pos = new Map(l.map((i, n) => [i.value, n]));
  return [...items].sort((a, b) => (pos.get(value(a)) ?? 1e6) - (pos.get(value(b)) ?? 1e6));
}
