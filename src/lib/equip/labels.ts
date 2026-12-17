import type { Condition, PriceMode } from './types';

export const CONDITION_LABEL: Record<Condition, string> = { new: 'Neuf', demo: 'Démonstration', refurbished: 'Reconditionné', used: 'Occasion' };

export const SERVICE_LABEL: Record<string, string> = {
  installation: 'Installation',
  training: 'Formation',
  maintenance: 'Maintenance',
  extended_warranty: 'Extension de garantie',
  financing: 'Financement',
};

const nf = new Intl.NumberFormat('fr-FR');

/** « 42 000 MAD », « À partir de 185 000 MAD » ou « Sur devis ». */
export function equipPrice(priceMode: PriceMode, price: number | null): string {
  if (priceMode === 'quote' || price === null) return 'Sur devis';
  return `${priceMode === 'from' ? 'À partir de ' : ''}${nf.format(price)} MAD`;
}

/** Le comparateur renvoie les codes d'état bruts : on les traduit à l'affichage. */
export function compareValue(key: string, value: string): string {
  if (key === 'État') return CONDITION_LABEL[value as Condition] ?? value;
  return value.replace(/^(À partir de )?(\d+) MAD$/, (_m, from: string | undefined, n: string) => `${from ?? ''}${nf.format(Number(n))} MAD`);
}
