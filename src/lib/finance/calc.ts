import { ct } from '@/lib/content/current';
/**
 * Calculs Finance côté navigateur : mêmes formules que l'API (wisal-backend/src/modules/finance/finance.service.ts),
 * pour un résultat instantané pendant que l'utilisateur bouge les curseurs. Montants indicatifs.
 */
export type Row = { month: number; payment: number; interest: number; principal: number; remaining: number };
export type Simulation = { financed: number; monthlyPayment: number; residualValue: number; totalCost: number; totalPaid: number; annualRate: number; schedule: Row[] };

const round2 = (v: number) => Math.round(v * 100) / 100;

/** Mensualité constante (annuité) avec valeur résiduelle éventuelle (leasing). */
export function monthlyPayment(principal: number, annualRate: number, months: number, residual = 0): number {
  const r = annualRate / 100 / 12;
  if (r === 0) return (principal - residual) / months;
  const f = Math.pow(1 + r, months);
  return ((principal - residual / f) * r) / (1 - 1 / f);
}

export function simulate(input: { type: 'credit' | 'leasing'; amount: number; durationMonths: number; annualRate: number; downPayment: number; residualPercent: number }): Simulation {
  const financed = input.amount - input.downPayment;
  const residual = input.type === 'leasing' ? (financed * input.residualPercent) / 100 : 0;
  const payment = monthlyPayment(financed, input.annualRate, input.durationMonths, residual);
  const r = input.annualRate / 100 / 12;
  const schedule: Row[] = [];
  let remaining = financed;
  for (let m = 1; m <= input.durationMonths; m++) {
    const interest = remaining * r;
    const principal = payment - interest;
    remaining = Math.max(0, remaining - principal);
    schedule.push({ month: m, payment: round2(payment), interest: round2(interest), principal: round2(principal), remaining: round2(m === input.durationMonths ? residual : remaining) });
  }
  const totalPaid = payment * input.durationMonths + residual;
  return { financed: round2(financed), monthlyPayment: round2(payment), residualValue: round2(residual), totalCost: round2(totalPaid - financed), totalPaid: round2(totalPaid), annualRate: input.annualRate, schedule };
}

/** Capacité d'emprunt : mensualité max = revenus × taux d'endettement max − charges. */
export function capacity(input: { monthlyIncome: number; monthlyCharges: number; durationMonths: number; annualRate: number; maxDebtRatio: number }) {
  const maxPayment = Math.max(0, input.monthlyIncome * input.maxDebtRatio - input.monthlyCharges);
  const r = input.annualRate / 100 / 12;
  const principal = r === 0 ? maxPayment * input.durationMonths : (maxPayment * (1 - Math.pow(1 + r, -input.durationMonths))) / r;
  return { maxMonthlyPayment: Math.round(maxPayment), maxLoan: Math.floor(principal / 1000) * 1000, maxDebtRatio: input.maxDebtRatio, annualRate: input.annualRate };
}

/** Résumé annuel de l'échéancier (intérêts, capital remboursé, capital restant en fin d'année). */
export function yearlySummary(schedule: Row[]) {
  const years: { year: number; interest: number; principal: number; remaining: number }[] = [];
  for (const row of schedule) {
    const y = Math.ceil(row.month / 12);
    const cur = years[y - 1] ?? (years[y - 1] = { year: y, interest: 0, principal: 0, remaining: 0 });
    cur.interest += row.interest;
    cur.principal += row.principal;
    cur.remaining = row.remaining;
  }
  return years.map((y) => ({ ...y, interest: round2(y.interest), principal: round2(y.principal) }));
}

/** Années saisies (par demi-année) en mois entiers, unité de l'API et des calculs. */
export const toMonths = (years: number) => Math.round(years * 2) * 6;

const mad = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
export const formatMad = (v: number) => `${mad.format(Math.round(v))} MAD`;
export const formatDuration = (months: number) => {
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? (y > 1 ? ct('site.financement.duree_n_ans', '{n} ans', { n: y }) : ct('site.financement.duree_n_an', '{n} an', { n: y })) : '', m ? ct('site.financement.duree_n_mois', '{n} mois', { n: m }) : ''].filter(Boolean).join(' ') || ct('site.financement.duree_n_mois', '{n} mois', { n: 0 });
};
