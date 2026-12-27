'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { capacity, formatMad } from '@/lib/finance/calc';
import type { FinanceMeta } from '@/lib/finance/types';
import { demandeHref } from '@/lib/projet/prefill';
import { DureeField } from './duree-field';
import { RangeField } from './range-field';

/** Capacité d'emprunt : revenus, charges et durée → mensualité et montant maximum (même formule que l'API). */
export function CapacityCalculator({ meta }: { meta: FinanceMeta }) {
  const { t: tf } = useDictionary();
  const [income, setIncome] = useState(40_000);
  const [charges, setCharges] = useState(3_000);
  const [months, setMonths] = useState(120);
  // Exemple de départ : tant que la personne n'a pas donné ses revenus, ce résultat n'est pas le sien
  const [mine, setMine] = useState({ income: false, months: false });
  const own = <T,>(field: 'income' | 'months', set: (v: T) => void) => (v: T) => {
    setMine((m) => ({ ...m, [field]: true }));
    set(v);
  };
  const rate = (meta.indicativeRates.credit.min + meta.indicativeRates.credit.max) / 2;
  const r = useMemo(() => capacity({ monthlyIncome: income, monthlyCharges: charges, durationMonths: months, annualRate: rate, maxDebtRatio: meta.indicativeRates.maxDebtRatio }), [income, charges, months, rate, meta]);
  return (
    <section aria-labelledby="cap-title" className="grid gap-5 rounded-[var(--radius)] shadow-card bg-card p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div>
        <h2 id="cap-title" className="text-xl font-bold text-brand-ink">{tf('site.financement.combien_pouvez_vous_emprunter', 'Combien pouvez-vous emprunter ?')}</h2>
        <p className="mt-1 text-base text-subtle">
          {tf('site.financement.estimation_basee_sur_un_taux_d', 'Estimation basée sur un taux d’endettement de') + ' '}{Math.round(meta.indicativeRates.maxDebtRatio * 100)}{' ' + tf('site.financement.de_vos_revenus_la_regle_la_plus_courante', '% de vos revenus, la règle la plus courante des banques.')}</p>
        <div className="mt-6 grid gap-6">
          <RangeField label={tf('site.financement.revenus_nets_mensuels_mad', 'Revenus nets mensuels (MAD)')} value={income} onChange={own('income', setIncome)} min={5_000} max={300_000} step={1_000} format={formatMad} />
          <RangeField label={tf('site.financement.credits_et_charges_en_cours_par_mois_mad', 'Crédits et charges en cours par mois (MAD)')} value={charges} onChange={setCharges} min={0} max={150_000} step={500} format={formatMad} />
          <DureeField label={tf('site.financement.duree_souhaitee_annees', 'Durée souhaitée (années)')} months={months} onChange={own('months', setMonths)} max={180} />
        </div>
      </div>
      <div aria-live="polite" className="flex flex-col justify-center rounded-[var(--radius)] bg-brand-soft p-6 lg:self-center">
        <p className="text-base text-brand-ink">{tf('site.financement.vous_pourriez_emprunter_jusqu_a', 'Vous pourriez emprunter jusqu’à')}</p>
        <p className="font-display text-4xl font-bold text-ink" data-testid="capacity">{formatMad(r.maxLoan)}</p>
        <p className="mt-1 text-base text-subtle">{tf('site.financement.avec_une_mensualite_maximale_de', 'avec une mensualité maximale de') + ' '}{formatMad(r.maxMonthlyPayment)}</p>
        {r.maxLoan > 0 ? (
          <Link href={demandeHref({ type: mine.income || mine.months ? 'credit' : undefined, montant: mine.income ? r.maxLoan : undefined, duree: mine.months ? months : undefined })} className="mt-5 inline-flex min-h-11 items-center gap-1 text-base font-semibold text-brand-ink hover:underline">
            {tf('site.financement.etudier_mon_projet_avec_un_conseiller', 'Étudier mon projet avec un conseiller') + ' '}<ArrowRight size={16} aria-hidden />
          </Link>
        ) : (
          <p className="mt-4 text-base text-subtle">{tf('site.financement.vos_charges_depassent_la_capacite', 'Vos charges dépassent la capacité habituelle : un conseiller peut étudier d’autres solutions (durée plus longue, leasing).')}</p>
        )}
      </div>
    </section>
  );
}
