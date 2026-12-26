import { ct } from '@/lib/content/current';
import type { JobCard, Labels } from './types';

// fr-FR et non fr-MA : fr-MA groupe les milliers avec un point (« 5.000 ») alors que le site écrit « 5 000 »
const nf = new Intl.NumberFormat('fr-FR');

/** Salaire lisible : « 5 000 à 7 000 MAD / mois », « 30 % des honoraires », ou null si masqué. */
export function formatSalary(job: Pick<JobCard, 'price' | 'priceUnit'> & { job?: { salaryMax: number | null } | undefined }, max?: number | null): string | null {
  const min = job.price;
  const top = max ?? job.job?.salaryMax ?? null;
  if (min === null && top === null) return null;
  if (job.priceUnit === 'percent') return ct('site.emploi.montant_des_honoraires', '{montant} % des honoraires', { montant: (min ?? top)! });
  const unit = job.priceUnit === 'day' ? ct('site.emploi.unite_jour', ' / jour') : ct('site.emploi.unite_mois', ' / mois');
  if (min !== null && top !== null && top > min) return ct('site.emploi.montant_a_v2_madunit', '{montant} à {montant_max} MAD{unit}', { montant: nf.format(min), montant_max: nf.format(top), unit });
  return ct('site.emploi.montant_madunit', '{montant} MAD{unit}', { montant: nf.format((min ?? top)!), unit });
}

export const label = (labels: Labels, key: string | null | undefined) => (key ? (labels[key] ?? key) : '');

export const STATUS_TONE: Record<string, string> = {
  submitted: 'bg-page text-subtle',
  viewed: 'bg-brand-soft text-brand-ink',
  shortlisted: 'bg-brand-soft text-brand-ink',
  interview: 'bg-brand-soft text-brand-ink',
  offer: 'bg-ok-soft text-ok',
  hired: 'bg-ok-soft text-ok',
  rejected: 'bg-page text-subtle-2',
  withdrawn: 'bg-page text-subtle-2',
};


// @dictionnaire statut.offre_emploi
export const JOB_STATUS: Record<string, { label: string; tone: string }> = {
  draft: { label: 'Brouillon', tone: 'bg-page text-subtle' },
  pending_review: { label: 'En vérification', tone: 'bg-brand-soft text-brand-ink' },
  published: { label: 'En ligne', tone: 'bg-ok-soft text-ok' },
  rejected: { label: 'Refusée', tone: 'bg-page text-danger' },
  expired: { label: 'Expirée', tone: 'bg-page text-subtle-2' },
  archived: { label: 'Archivée', tone: 'bg-page text-subtle-2' },
};
