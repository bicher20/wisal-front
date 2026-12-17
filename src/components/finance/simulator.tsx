'use client';

import { Disclosure, Tabs } from '@heroui/react';
import { ArrowRight, Info } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { formatDuration, formatMad, simulate, yearlySummary } from '@/lib/finance/calc';
import type { FinanceMeta } from '@/lib/finance/types';
import { RangeField } from './range-field';

type Kind = 'credit' | 'leasing';
const pct = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/** Simulateur crédit / leasing : calcul instantané dans le navigateur avec la même formule que l'API. */
export function Simulator({ meta }: { meta: FinanceMeta }) {
  const [kind, setKind] = useState<Kind>('credit');
  const [amount, setAmount] = useState(500_000);
  const [down, setDown] = useState(0);
  const [months, setMonths] = useState(84);
  const mid = (k: Kind) => Math.round(((meta.indicativeRates[k].min + meta.indicativeRates[k].max) / 2) * 100) / 100;
  const [rates, setRates] = useState<Record<Kind, number>>({ credit: mid('credit'), leasing: mid('leasing') });
  const [residual, setResidual] = useState(2);
  const rate = rates[kind];
  const safeDown = Math.min(down, amount - 10_000);

  const result = useMemo(
    () => simulate({ type: kind, amount, durationMonths: months, annualRate: rate, downPayment: Math.max(0, safeDown), residualPercent: kind === 'leasing' ? residual : 0 }),
    [kind, amount, months, rate, safeDown, residual],
  );
  const years = useMemo(() => yearlySummary(result.schedule), [result]);
  const range = meta.indicativeRates[kind];
  const requestHref = `/finance/demande?type=${kind}&montant=${amount}&duree=${months}&apport=${Math.max(0, safeDown)}`;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
      <section aria-labelledby="sim-title" className="rounded-[var(--radius)] border border-line bg-card p-5 sm:p-6">
        <h2 id="sim-title" className="text-xl font-bold text-ink">Simulez votre financement</h2>
        <Tabs selectedKey={kind} onSelectionChange={(k) => setKind(k as Kind)} className="mt-4">
          <Tabs.ListContainer>
            <Tabs.List aria-label="Type de financement" className="w-full">
              <Tabs.Tab id="credit" className="flex-1">
                Crédit bancaire
                <Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="leasing" className="flex-1">
                Leasing
                <Tabs.Indicator />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>
        </Tabs>
        <p className="mt-3 text-sm text-subtle">
          {kind === 'credit'
            ? 'Vous empruntez et devenez propriétaire tout de suite : adapté au local, à la reprise d’un cabinet ou aux travaux.'
            : 'La société de leasing achète le matériel et vous le loue ; vous pouvez le racheter en fin de contrat pour la valeur résiduelle. Adapté à l’équipement.'}
        </p>
        <div className="mt-6 grid gap-6">
          <RangeField label="Montant du projet (MAD)" value={amount} onChange={setAmount} min={50_000} max={5_000_000} step={10_000} format={formatMad} />
          <RangeField label="Apport personnel (MAD)" value={Math.max(0, safeDown)} onChange={setDown} min={0} max={Math.max(0, amount - 10_000)} step={5_000} format={formatMad} />
          <RangeField label="Durée (mois)" value={months} onChange={setMonths} min={12} max={kind === 'leasing' ? 84 : 180} step={6} format={formatDuration} hint={formatDuration(months)} />
          <RangeField
            label="Taux annuel (%)"
            value={rate}
            onChange={(v) => setRates((r) => ({ ...r, [kind]: v }))}
            min={2}
            max={14}
            step={0.05}
            format={(v) => `${pct.format(v)} %`}
            inputFormat={{ maximumFractionDigits: 2 }}
            hint={`Fourchette indicative : ${pct.format(range.min)} – ${pct.format(range.max)} %`}
          />
          {kind === 'leasing' && (
            <RangeField label="Valeur résiduelle (% du montant financé)" value={residual} onChange={setResidual} min={0} max={30} step={1} format={(v) => `${v} %`} />
          )}
        </div>
      </section>

      <aside aria-live="polite" className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-[var(--radius)] bg-brand p-6 text-white shadow-card">
          <p className="text-sm text-white/80">{kind === 'credit' ? 'Mensualité estimée' : 'Loyer mensuel estimé'}</p>
          <p className="mt-1 font-display text-4xl font-bold" data-testid="monthly">{formatMad(result.monthlyPayment)}</p>
          <p className="mt-1 text-sm text-white/80">pendant {formatDuration(months)}, à {pct.format(rate)} %</p>
          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-white/20 pt-4 text-sm">
            <div>
              <dt className="text-white/70">Montant financé</dt>
              <dd className="font-semibold">{formatMad(result.financed)}</dd>
            </div>
            <div>
              <dt className="text-white/70">Coût total estimé</dt>
              <dd className="font-semibold">{formatMad(result.totalCost)}</dd>
            </div>
            <div>
              <dt className="text-white/70">Total remboursé</dt>
              <dd className="font-semibold">{formatMad(result.totalPaid)}</dd>
            </div>
            {kind === 'leasing' && (
              <div>
                <dt className="text-white/70">Rachat en fin de contrat</dt>
                <dd className="font-semibold">{formatMad(result.residualValue)}</dd>
              </div>
            )}
          </dl>
          <Link href={requestHref} className="mt-5 flex h-12 items-center justify-center gap-2 rounded-xl bg-white font-semibold text-brand-ink hover:bg-white/90">
            Demander ce financement <ArrowRight size={18} aria-hidden />
          </Link>
          <p className="mt-2 text-center text-xs text-white/75">Gratuit et sans engagement : un conseiller Wisal étudie votre dossier.</p>
        </div>

        <Disclosure className="rounded-[var(--radius)] border border-line bg-card">
          <Disclosure.Heading>
            <button slot="trigger" className="flex w-full items-center justify-between px-5 py-4 text-left font-semibold text-ink">
              Résumé par année
              <Disclosure.Indicator />
            </button>
          </Disclosure.Heading>
          <Disclosure.Content>
            <Disclosure.Body className="px-5 pb-4">
              <table className="w-full text-sm">
                <caption className="sr-only">Échéancier résumé par année</caption>
                <thead>
                  <tr className="text-left text-xs text-subtle">
                    <th scope="col" className="py-1 font-medium">Année</th>
                    <th scope="col" className="py-1 text-right font-medium">Intérêts</th>
                    <th scope="col" className="py-1 text-right font-medium">Capital</th>
                    <th scope="col" className="py-1 text-right font-medium">Restant dû</th>
                  </tr>
                </thead>
                <tbody>
                  {years.map((y) => (
                    <tr key={y.year} className="border-t border-line">
                      <td className="py-1.5">{y.year}</td>
                      <td className="py-1.5 text-right">{formatMad(y.interest)}</td>
                      <td className="py-1.5 text-right">{formatMad(y.principal)}</td>
                      <td className="py-1.5 text-right">{formatMad(y.remaining)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Disclosure.Body>
          </Disclosure.Content>
        </Disclosure>

        <p className="flex gap-2 px-1 text-xs text-subtle">
          <Info size={16} className="mt-px shrink-0" aria-hidden />
          {meta.disclaimer}
        </p>
      </aside>
    </div>
  );
}
