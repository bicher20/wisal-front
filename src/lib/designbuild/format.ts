import { clabel, ct, dictLabels, dictMap } from '@/lib/content/current';
import type { ProCard, ProjectStatus, Rubric } from './types';

// @dictionnaire rubriques (nom), <rubrique>.pros et <rubrique>.bouton
export const RUBRIC_COPY: Record<Rubric, { name: string; short: string; pros: string; request: string; requestPath: string }> = dictMap({
  design: { name: 'Aménagement', short: 'Aménagement', pros: 'architectes et designers de cabinets', request: 'Décrire mon projet', requestPath: '/design/projet' },
  build: { name: 'Travaux', short: 'Travaux', pros: 'entreprises de travaux', request: 'Demander des devis', requestPath: '/build/devis' },
} as Record<Rubric, { name: string; short: string; pros: string; request: string; requestPath: string }>, (k, v) => ({ ...v, name: clabel('rubriques', k, v.name), short: clabel('rubriques', k, v.short), pros: ct(`${k}.pros`, v.pros), request: ct(`${k}.bouton`, v.request) }));

// @dictionnaire statut.projet
export const PROJECT_STATUS: Record<ProjectStatus, { label: string; tone: string }> = dictLabels('statut.projet', {
  received: { label: 'Reçue par Wisal', tone: 'bg-page text-subtle' },
  forwarded: { label: 'Transmise aux professionnels', tone: 'bg-brand-soft text-brand-ink' },
  quoted: { label: 'Devis reçu', tone: 'bg-ok-soft text-ok' },
  in_progress: { label: 'En cours', tone: 'bg-brand-soft text-brand-ink' },
  completed: { label: 'Terminé', tone: 'bg-ok-soft text-ok' },
  cancelled: { label: 'Annulé', tone: 'bg-page text-subtle-2' },
});

const nf = new Intl.NumberFormat('fr-FR');
/** Montants comme sur le reste du site : « 1 500 MAD » (espaces fines insécables remplacées par des espaces). */
export const mad = (n: number) => ct('site.projets.montant_mad', '{montant} MAD', { montant: nf.format(n).replace(/\u202f|\u00a0/g, ' ') });

export function priceRange(p: Pick<ProCard, 'priceMinMad' | 'priceMaxMad' | 'priceUnit'>, units: Record<string, string>): string | null {
  if (p.priceMinMad === null && p.priceMaxMad === null) return null;
  const unit = p.priceUnit ? (units[p.priceUnit] ?? '').replace(/^MAD\s*/, '') : '';
  const fmt = (n: number) => nf.format(n).replace(/\u202f|\u00a0/g, ' ');
  const range = p.priceMinMad !== null && p.priceMaxMad !== null ? ct('site.projets.fourchette', '{min} – {max} MAD', { min: fmt(p.priceMinMad), max: fmt(p.priceMaxMad) }) : p.priceMinMad !== null ? ct('site.projets.a_partir_de', 'À partir de {montant} MAD', { montant: fmt(p.priceMinMad) }) : ct('site.projets.jusqu_a', 'Jusqu’à {montant} MAD', { montant: fmt(p.priceMaxMad!) });
  return unit ? `${range} ${unit}` : range;
}
