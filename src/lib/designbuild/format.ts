import type { ProCard, ProjectStatus, Rubric } from './types';

export const RUBRIC_COPY: Record<Rubric, { name: string; short: string; pros: string; request: string; requestPath: string }> = {
  design: { name: 'Aménagement', short: 'Aménagement', pros: 'architectes et designers de cabinets', request: 'Décrire mon projet', requestPath: '/design/projet' },
  build: { name: 'Travaux', short: 'Travaux', pros: 'entreprises de travaux', request: 'Demander des devis', requestPath: '/build/devis' },
};

export const PROJECT_STATUS: Record<ProjectStatus, { label: string; tone: string }> = {
  received: { label: 'Reçue par Wisal', tone: 'bg-page text-subtle' },
  forwarded: { label: 'Transmise aux professionnels', tone: 'bg-brand-soft text-brand-ink' },
  quoted: { label: 'Devis reçu', tone: 'bg-ok-soft text-ok' },
  in_progress: { label: 'En cours', tone: 'bg-brand-soft text-brand-ink' },
  completed: { label: 'Terminé', tone: 'bg-ok-soft text-ok' },
  cancelled: { label: 'Annulé', tone: 'bg-page text-subtle-2' },
};

const nf = new Intl.NumberFormat('fr-FR');
/** Montants comme sur le reste du site : « 1 500 MAD » (espaces fines insécables remplacées par des espaces). */
export const mad = (n: number) => `${nf.format(n).replace(/\u202f|\u00a0/g, ' ')} MAD`;

export function priceRange(p: Pick<ProCard, 'priceMinMad' | 'priceMaxMad' | 'priceUnit'>, units: Record<string, string>): string | null {
  if (p.priceMinMad === null && p.priceMaxMad === null) return null;
  const unit = p.priceUnit ? (units[p.priceUnit] ?? '').replace(/^MAD\s*/, '') : '';
  const fmt = (n: number) => nf.format(n).replace(/\u202f|\u00a0/g, ' ');
  const range = p.priceMinMad !== null && p.priceMaxMad !== null ? `${fmt(p.priceMinMad)} – ${fmt(p.priceMaxMad)} MAD` : p.priceMinMad !== null ? `À partir de ${fmt(p.priceMinMad)} MAD` : `Jusqu’à ${fmt(p.priceMaxMad!)} MAD`;
  return unit ? `${range} ${unit}` : range;
}
