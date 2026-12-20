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
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end justify-between gap-3">
        <NumberField
          value={value}
          onChange={(v) => Number.isFinite(v) && onChange(Math.min(max, Math.max(min, v)))}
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
      <Slider value={value} onChange={(v) => onChange(Array.isArray(v) ? v[0]! : v)} minValue={min} maxValue={max} step={step} aria-label={label} className="w-full">
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>
      <div className="flex justify-between text-xs text-subtle-2">
        <span>{format(min)}</span>
        {hint && <span className="text-subtle">{hint}</span>}
        <span>{format(max)}</span>
      </div>
    </div>
  );
}
