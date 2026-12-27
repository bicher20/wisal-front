'use client';

import { NumberField, Slider } from '@heroui/react';
import { Label } from '@/components/ui/field-label';

/**
 * Curseur + saisie au clavier synchronisés (comme les simulateurs bancaires) :
 * on glisse pour explorer, on tape pour un montant précis.
 */
export function RangeField({
  label,
  value,
  onChange,
  min,
  max,
  step,
  format,
  inputFormat,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  inputFormat?: Intl.NumberFormatOptions;
  hint?: string;
}) {
  // Le champ et le curseur redonnent parfois leur valeur sans que la personne ait rien changé : ce n'est pas un réglage
  const change = (v: number) => {
    const next = Math.min(max, Math.max(min, v));
    if (Number.isFinite(next) && next !== value) onChange(next);
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end justify-between gap-3">
        <NumberField
          value={value}
          onChange={change}
          minValue={min}
          maxValue={max}
          step={step}
          formatOptions={inputFormat ?? { maximumFractionDigits: 0 }}
          className="w-full"
        >
          <Label className="text-sm font-medium text-ink">{label}</Label>
          <NumberField.Group className="h-12">
            <NumberField.DecrementButton aria-label={`Diminuer ${label.toLowerCase()}`} />
            <NumberField.Input className="text-base font-semibold" />
            <NumberField.IncrementButton aria-label={`Augmenter ${label.toLowerCase()}`} />
          </NumberField.Group>
        </NumberField>
      </div>
      <Slider value={value} onChange={(v) => change(Array.isArray(v) ? v[0]! : v)} minValue={min} maxValue={max} step={step} aria-label={label} className="w-full">
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>
      <div className="flex justify-between gap-2 text-sm text-subtle">
        <span>{format(min)}</span>
        {hint && <span className="text-center font-medium text-ink">{hint}</span>}
        <span className="text-right">{format(max)}</span>
      </div>
    </div>
  );
}
