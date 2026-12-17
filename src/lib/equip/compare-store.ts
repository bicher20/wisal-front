/**
 * Sélection du comparateur (2 à 4 produits d'une même catégorie), gardée dans le navigateur.
 * L'API refuse de comparer des catégories différentes : la sélection n'accepte qu'une catégorie à la fois.
 */
export const MAX_COMPARE = 4;
export type CompareItem = { id: string; slug: string; name: string; photo: string | null; category: { slug: string; name: string } };
export type CompareState = { items: CompareItem[] };
export type AddResult = 'added' | 'already' | 'full' | 'other_category';

export function addItem(state: CompareState, item: CompareItem): { state: CompareState; result: AddResult } {
  if (state.items.some((i) => i.id === item.id)) return { state, result: 'already' };
  if (state.items.length && state.items[0]!.category.slug !== item.category.slug) return { state, result: 'other_category' };
  if (state.items.length >= MAX_COMPARE) return { state, result: 'full' };
  return { state: { items: [...state.items, item] }, result: 'added' };
}

export function removeItem(state: CompareState, id: string): CompareState {
  return { items: state.items.filter((i) => i.id !== id) };
}

/** Remplace la sélection par ce seul produit (changement de catégorie confirmé par l'utilisateur). */
export function replaceWith(item: CompareItem): CompareState {
  return { items: [item] };
}

const KEY = 'wisal.equip.compare';
const EMPTY: CompareState = { items: [] };
let current: CompareState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load(): CompareState {
  if (loaded || typeof window === 'undefined') return current;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as CompareState) : EMPTY;
    current = Array.isArray(parsed.items) ? { items: parsed.items.slice(0, MAX_COMPARE) } : EMPTY;
  } catch {
    current = EMPTY;
  }
  return current;
}

export function setCompare(next: CompareState) {
  current = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // stockage indisponible (navigation privée) : la sélection vit le temps de la page
  }
  listeners.forEach((l) => l());
}

export const compareStore = {
  subscribe(l: () => void) {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        loaded = false;
        load();
        l();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener('storage', onStorage);
    };
  },
  get: () => load(),
  getServer: () => EMPTY,
};
