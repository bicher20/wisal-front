import { describe, expect, it } from 'vitest';
import { capacity, formatDuration, formatMad, simulate, yearlySummary } from '../calc';

// Valeurs de référence produites par l'API (finance.service.ts) le 17/12/2026 : le navigateur doit afficher exactement les mêmes chiffres.
describe('simulate (identique à l’API)', () => {
  it('crédit 500 000 MAD sur 84 mois à 6,5 %', () => {
    const s = simulate({ type: 'credit', amount: 500000, durationMonths: 84, annualRate: 6.5, downPayment: 0, residualPercent: 0 });
    expect(s).toMatchObject({ financed: 500000, monthlyPayment: 7424.72, residualValue: 0, totalCost: 123676.33, totalPaid: 623676.33 });
    expect(s.schedule[0]).toEqual({ month: 1, payment: 7424.72, interest: 2708.33, principal: 4716.38, remaining: 495283.62 });
    expect(s.schedule.at(-1)).toEqual({ month: 84, payment: 7424.72, interest: 40, principal: 7384.72, remaining: 0 });
  });

  it('leasing 300 000 MAD, apport 30 000, valeur résiduelle 5 %, 60 mois à 7,25 %', () => {
    const s = simulate({ type: 'leasing', amount: 300000, durationMonths: 60, annualRate: 7.25, downPayment: 30000, residualPercent: 5 });
    expect(s).toMatchObject({ financed: 270000, monthlyPayment: 5190.88, residualValue: 13500, totalCost: 54952.72, totalPaid: 324952.72 });
    expect(s.schedule.at(-1)?.remaining).toBe(13500);
  });

  it('taux nul', () => {
    const s = simulate({ type: 'credit', amount: 100000, durationMonths: 12, annualRate: 0, downPayment: 0, residualPercent: 0 });
    expect(s).toMatchObject({ monthlyPayment: 8333.33, totalCost: 0, totalPaid: 100000 });
  });
});

describe('capacity (identique à l’API)', () => {
  it('40 000 MAD de revenus, 3 000 de charges, 120 mois à 6,5 %, endettement 40 %', () => {
    expect(capacity({ monthlyIncome: 40000, monthlyCharges: 3000, durationMonths: 120, annualRate: 6.5, maxDebtRatio: 0.4 })).toEqual({ maxMonthlyPayment: 13000, maxLoan: 1144000, maxDebtRatio: 0.4, annualRate: 6.5 });
  });
  it('charges supérieures à la capacité : zéro', () => {
    expect(capacity({ monthlyIncome: 5000, monthlyCharges: 4000, durationMonths: 60, annualRate: 6, maxDebtRatio: 0.4 }).maxLoan).toBe(0);
  });
});

describe('affichage', () => {
  it('résumé annuel cohérent avec l’échéancier', () => {
    const s = simulate({ type: 'credit', amount: 500000, durationMonths: 84, annualRate: 6.5, downPayment: 0, residualPercent: 0 });
    const y = yearlySummary(s.schedule);
    expect(y).toHaveLength(7);
    expect(y.at(-1)?.remaining).toBe(0);
    expect(Math.round(y.reduce((t, r) => t + r.principal, 0))).toBe(500000);
  });
  it('durées lisibles', () => {
    expect(formatDuration(84)).toBe('7 ans');
    expect(formatDuration(18)).toBe('1 an 6 mois');
    expect(formatDuration(6)).toBe('6 mois');
  });
  it('montants au format du site', () => {
    expect(formatMad(1144000).replace(/\s/g, ' ')).toBe('1 144 000 MAD');
  });
});
