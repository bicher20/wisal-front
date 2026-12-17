import type { JobCard, Labels } from './types';

// fr-FR et non fr-MA : fr-MA groupe les milliers avec un point (« 5.000 ») alors que le site écrit « 5 000 »
const nf = new Intl.NumberFormat('fr-FR');

/** Salaire lisible : « 5 000 à 7 000 MAD / mois », « 30 % des honoraires », ou null si masqué. */
export function formatSalary(job: Pick<JobCard, 'price' | 'priceUnit'> & { job?: { salaryMax: number | null } | undefined }, max?: number | null): string | null {
  const min = job.price;
  const top = max ?? job.job?.salaryMax ?? null;
  if (min === null && top === null) return null;
  if (job.priceUnit === 'percent') return `${min ?? top} % des honoraires`;
  const unit = job.priceUnit === 'day' ? ' / jour' : ' / mois';
  if (min !== null && top !== null && top > min) return `${nf.format(min)} à ${nf.format(top)} MAD${unit}`;
  return `${nf.format((min ?? top)!)} MAD${unit}`;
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

/** Villes proposées dans les filtres (mêmes villes que les autres rubriques). */
export const CITIES = ['Casablanca', 'Rabat', 'Marrakech', 'Tanger', 'Fès', 'Agadir', 'Meknès', 'Oujda', 'Kénitra', 'Tétouan', 'El Jadida', 'Salé'];
