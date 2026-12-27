import Link from 'next/link';
import type { DictTools } from '@/lib/content/shared';
import { PRICING_PATH } from '@/lib/rubrics';
import type { Pricing } from '@/lib/site/pricing';

/** Ce que coûte l'ouverture d'un CV, en une phrase (réglages de l'API). */
export function phraseCv(t: DictTools['t'], perCv: number): string {
  if (perCv === 0) return t('tarifs.cv_gratuit', 'Ouvrir un CV ne coûte aucun crédit.');
  return perCv > 1 ? t('tarifs.cv_n', 'Ouvrir un CV coûte {n} crédits.', { n: perCv }) : t('tarifs.cv_1', 'Ouvrir un CV coûte 1 crédit.');
}

export function phraseOfferts(t: DictTools['t'], n: number): string | null {
  if (n === 0) return null;
  return n > 1 ? t('tarifs.offerts_n', '{n} crédits sont offerts à l’inscription.', { n }) : t('tarifs.offerts_1', '1 crédit est offert à l’inscription.');
}

/** Rappel du coût à côté de la CVthèque (page Emploi). API injoignable : le lien seul, jamais un montant supposé. */
export function CoutCvtheque({ pricing, t }: { pricing: Pricing | null; t: DictTools['t'] }) {
  return (
    <p className="mt-3 text-sm text-subtle">
      <strong className="font-semibold text-ink">{t('tarifs.cvtheque', 'CVthèque')}</strong>
      {pricing ? ` : ${[phraseCv(t, pricing.credits.perCv), phraseOfferts(t, pricing.credits.welcome)].filter(Boolean).join(' ')}` : ''}{' '}
      <Link href={PRICING_PATH} className="inline-flex min-h-6 items-center font-semibold text-brand-ink underline underline-offset-2">{t('tarifs.voir', 'Voir les tarifs')}</Link>
    </p>
  );
}
