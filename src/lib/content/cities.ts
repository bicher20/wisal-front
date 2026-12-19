import type { DictItem } from './shared';

/**
 * Villes proposées partout (filtres, formulaires, pages ville) : une seule liste, modifiable dans l'admin
 * (Libellés et listes > Listes d’options > Villes proposées). Valeur = adresse de la page ville (« beni-mellal »),
 * libellé = nom affiché et enregistré dans les annonces (« Béni Mellal »). Ci-dessous : la liste par défaut.
 */
export const DEFAULT_CITIES: DictItem[] = [
  ['casablanca', 'Casablanca'],
  ['rabat', 'Rabat'],
  ['marrakech', 'Marrakech'],
  ['tanger', 'Tanger'],
  ['fes', 'Fès'],
  ['agadir', 'Agadir'],
  ['meknes', 'Meknès'],
  ['oujda', 'Oujda'],
  ['kenitra', 'Kénitra'],
  ['tetouan', 'Tétouan'],
  ['sale', 'Salé'],
  ['temara', 'Témara'],
  ['mohammedia', 'Mohammédia'],
  ['el-jadida', 'El Jadida'],
  ['beni-mellal', 'Béni Mellal'],
  ['nador', 'Nador'],
  ['safi', 'Safi'],
  ['laayoune', 'Laâyoune'],
].map(([value, label]) => ({ value: value!, label: label! }));

/** Noms des villes (valeurs des filtres et des formulaires) depuis un dictionnaire ou ses outils. */
export const cityNames = (tools: { free: (key: string, fallback: DictItem[]) => DictItem[] }) => tools.free('villes', DEFAULT_CITIES).map((c) => c.label);

/** Options [valeur, libellé] des sélecteurs de ville. */
export const cityOptions = (names: string[]): [string, string][] => names.map((c) => [c, c]);

/** Budgets et choix numériques des filtres : la valeur doit être un nombre (ou « gratuit » pour les formations). */
export const isAmount = (v: string) => /^\d{1,9}$/.test(v);
export const toPairs = (items: DictItem[]): [string, string][] => items.map((i) => [i.value, i.label]);
export const fromPairs = (pairs: [string, string][]): DictItem[] => pairs.map(([value, label]) => ({ value, label }));
