/**
 * Dictionnaire du site (« rien en dur », décision du 18/12/2026) : libellés et listes modifiables par l'équipe Wisal
 * dans l'admin (Contenus > Libellés et listes). Chaque appel donne la valeur par défaut du code : si l'API ne répond pas
 * ou qu'une clé manque, la page affiche ce texte (jamais de page cassée).
 */
export type DictItem = { value: string; label: string; description?: string };
export type Dictionary = { texts: Record<string, string>; lists: Record<string, DictItem[]> };
export const EMPTY_DICTIONARY: Dictionary = { texts: {}, lists: {} };

/** Remplace les variables {nom} d'un texte. */
export function fill(s: string, vars?: Record<string, string | number>): string {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Outils de lecture d'un dictionnaire, avec repli sur les valeurs du code. */
export function dictTools(d: Dictionary) {
  const t = (key: string, fallback: string, vars?: Record<string, string | number>) => fill(d.texts[key] || fallback, vars);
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
  return { t, list, free, label, description, labels, record };
}
export type DictTools = ReturnType<typeof dictTools>;

/** Convertit une table du code en liste par défaut. */
export const toItems = (r: Record<string, string | { label: string; hint?: string }>): DictItem[] =>
  Object.entries(r).map(([value, v]) => (typeof v === 'string' ? { value, label: v } : { value, label: v.label, ...(v.hint ? { description: v.hint } : {}) }));
