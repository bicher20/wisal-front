/**
 * Dictionnaire du site (« rien en dur », décision du 18/12/2026) : libellés et listes modifiables par l'équipe Wisal
 * dans l'admin (Contenus > Libellés et listes). Chaque appel donne la valeur par défaut du code : si l'API ne répond pas
 * ou qu'une clé manque, la page affiche ce texte (jamais de page cassée).
 */
export type DictItem = { value: string; label: string; description?: string };
export type Dictionary = { texts: Record<string, string>; lists: Record<string, DictItem[]> };
export const EMPTY_DICTIONARY: Dictionary = { texts: {}, lists: {} };

/**
 * Espaces de début et de fin du texte d'origine (« · {n} ans » collé à un nombre, « dès ») gardés autour du texte de
 * l'admin : le champ de l'admin retire les espaces aux extrémités, la mise en page ne doit pas en dépendre.
 */
export function keepSpaces(value: string, fallback: string): string {
  const lead = /^\s*/.exec(fallback)![0];
  const trail = /\s*$/.exec(fallback)![0];
  return lead + value.trim() + trail;
}

/** Remplace les variables {nom} d'un texte. */
export function fill(s: string, vars?: Record<string, string | number>): string {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

// @dictionnaire rappel.sans_delai
const SANS_DELAI = 'dès que possible';
/**
 * `{rappel}` et `{rappel_court}` : délai de rappel promis. L'API les remplit avec son réglage dans tous les textes qu'elle sert ; il n'en reste que
 * si elle n'a pas répondu ou ne connaît pas encore ce texte. Dans ce cas, aucun délai n'est annoncé : le site n'en garde pas de copie.
 */
export const fillRappel = (s: string, d: Dictionary): string => (s.includes('{rappel') ? s.replace(/\{rappel(_court)?\}/g, d.texts['rappel.sans_delai'] || SANS_DELAI) : s);

/**
 * Texte du dictionnaire déclaré hors d'un composant (tableaux de menus, d'onglets, d'options) : `msg('clé', 'texte')`
 * garde la clé et le texte du code ; le composant l'affiche avec `tm(…)` (texte de l'admin, sinon celui du code).
 */
export type Msg = { readonly key: string; readonly fallback: string };
export const msg = (key: string, fallback: string): Msg => ({ key, fallback });

/** Outils de lecture d'un dictionnaire, avec repli sur les valeurs du code. */
export function dictTools(d: Dictionary) {
  const t = (key: string, fallback: string, vars?: Record<string, string | number>) => fillRappel(fill(d.texts[key] ? keepSpaces(d.texts[key], fallback) : fallback, vars), d);
  /** Texte déclaré par msg() (ou texte déjà prêt, venu de l'API). */
  const tm = (m: Msg | string, vars?: Record<string, string | number>) => (typeof m === 'string' ? fill(m, vars) : t(m.key, m.fallback, vars));
  /** Liste : l'ordre et le masquage viennent de l'admin ; les valeurs inconnues du code sont ignorées si `known` est donné. */
  const list = (key: string, fallback: DictItem[]): DictItem[] => {
    const l = d.lists[key];
    if (!l?.length) return fallback;
    const known = new Set(fallback.map((f) => f.value));
    return fallback.length ? l.filter((i) => known.has(i.value)) : l;
  };
  /**
   * Liste libre (villes, budgets…) : celle de l'admin telle quelle (ajouts, retraits, ordre), sinon celle du code.
   * `valid` écarte une valeur que le code ne sait pas utiliser (ex. budget non numérique).
   */
  const free = (key: string, fallback: DictItem[], valid?: (value: string) => boolean): DictItem[] => {
    const l = d.lists[key]?.filter((i) => !valid || valid(i.value));
    return l?.length ? l : fallback;
  };
  /** Libellé d'une valeur (statut…) : celui de l'admin, sinon celui du code. */
  const label = (key: string, value: string, fallback: string) => d.lists[key]?.find((i) => i.value === value)?.label || fallback;
  const description = (key: string, value: string, fallback: string) => d.lists[key]?.find((i) => i.value === value)?.description || fallback;
  /** Fusionne une table du code { valeur: { label, … } } avec les libellés modifiés (les autres champs, comme la couleur, restent). */
  const labels = <T extends { label: string }>(key: string, base: Record<string, T>): Record<string, T> =>
    Object.fromEntries(Object.entries(base).map(([k, v]) => [k, { ...v, label: label(key, k, v.label) }]));
  /** Table { valeur: libellé } fusionnée avec les libellés modifiés. */
  const record = (key: string, base: Record<string, string>): Record<string, string> => Object.fromEntries(Object.entries(base).map(([k, v]) => [k, label(key, k, v)]));
  return { t, tm, list, free, label, description, labels, record };
}
export type DictTools = ReturnType<typeof dictTools>;

/** Convertit une table du code en liste par défaut. */
export const toItems = (r: Record<string, string | { label: string; hint?: string }>): DictItem[] =>
  Object.entries(r).map(([value, v]) => (typeof v === 'string' ? { value, label: v } : { value, label: v.label, ...(v.hint ? { description: v.hint } : {}) }));
