'use client';

import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { capacity, formatDuration, formatMad } from '@/lib/finance/calc';
import type { FinanceMeta } from '@/lib/finance/types';
import { RangeField } from './range-field';

/** Capacité d'emprunt : revenus, charges et durée → mensualité et montant maximum (même formule que l'API). */
export function CapacityCalculator({ meta }: { meta: FinanceMeta }) {
  const [income, setIncome] = useState(40_000);
  const [charges, setCharges] = useState(3_000);
  const [months, setMonths] = useState(120);
  const rate = (meta.indicativeRates.credit.min + meta.indicativeRates.credit.max) / 2;
  const r = useMemo(() => capacity({ monthlyIncome: income, monthlyCharges: charges, durationMonths: months, annualRate: rate, maxDebtRatio: meta.indicativeRates.maxDebtRatio }), [income, charges, months, rate, meta]);
  return (
    <section aria-labelledby="cap-title" className="grid gap-5 rounded-[var(--radius)] border border-line bg-card p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div>
        <h2 id="cap-title" className="text-xl font-bold text-ink">Combien pouvez-vous emprunter ?</h2>
        <p className="mt-1 text-sm text-subtle">
          Estimation basée sur un taux d’endettement de {Math.round(meta.indicativeRates.maxDebtRatio * 100)} % de vos revenus, la règle la plus courante des banques.
        </p>
        <div className="mt-6 grid gap-6">
          <RangeField label="Revenus nets mensuels (MAD)" value={income} onChange={setIncome} min={5_000} max={300_000} step={1_000} format={formatMad} />
          <RangeField label="Crédits et charges en cours par mois (MAD)" value={charges} onChange={setCharges} min={0} max={150_000} step={500} format={formatMad} />
          <RangeField label="Durée souhaitée (mois)" value={months} onChange={setMonths} min={12} max={180} step={6} format={formatDuration} hint={formatDuration(months)} />
        </div>
      </div>
      <div aria-live="polite" className="flex flex-col justify-center rounded-[var(--radius)] bg-brand-soft p-6 lg:self-center">
        <p className="text-sm text-brand-ink">Vous pourriez emprunter jusqu’à</p>
        <p className="font-display text-4xl font-bold text-ink" data-testid="capacity">{formatMad(r.maxLoan)}</p>
        <p className="mt-1 text-sm text-subtle">avec une mensualité maximale de {formatMad(r.maxMonthlyPayment)}</p>
        {r.maxLoan > 0 ? (
          <Link href={`/finance/demande?type=credit&montant=${r.maxLoan}&duree=${months}`} className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
            Étudier mon projet avec un conseiller <ArrowRight size={16} aria-hidden />
          </Link>
        ) : (
          <p className="mt-4 text-sm text-subtle">Vos charges dépassent la capacité habituelle : un conseiller peut étudier d’autres solutions (durée plus longue, leasing).</p>
        )}
      </div>
    </section>
  );
}
