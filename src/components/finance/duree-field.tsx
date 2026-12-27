'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDuration, toMonths } from '@/lib/finance/calc';
import { RangeField } from './range-field';

/** Durée d'un prêt : réglée et affichée en années, par demi-année ; les mois en complément. La valeur reste en mois pour les calculs. */
export function DureeField({ label, months, onChange, max }: { label: string; months: number; onChange: (months: number) => void; max: number }) {
  const { t: tf } = useDictionary();
  return (
    <RangeField
      label={label}
      value={months / 12}
      onChange={(v) => onChange(toMonths(v))}
      min={1}
      max={max / 12}
      step={0.5}
      format={(v) => formatDuration(toMonths(v))}
      inputFormat={{ maximumFractionDigits: 1 }}
      hint={tf('site.financement.soit_mois', 'soit {n} mois', { n: months })}
    />
  );
}
