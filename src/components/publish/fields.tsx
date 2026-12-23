'use client';
import { ct } from '@/lib/content/current';

import { Description, Input, ListBox, Select, TextArea, TextField } from '@heroui/react';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { onRadioKeys, radioTab } from '@/lib/radio-keys';

/** Champs du formulaire de publication : HeroUI + message d'erreur affiché sous le champ. */

export function Text({
  label,
  value,
  onChange,
  error,
  hint,
  required,
  placeholder,
  inputMode,
  type = 'text',
  maxLength,
  suffix,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | undefined;
  hint?: string;
  required?: boolean;
  placeholder?: string;
  inputMode?: 'numeric' | 'decimal' | 'text';
  type?: 'text' | 'date';
  maxLength?: number;
  suffix?: string;
  autoComplete?: string;
}) {
  return (
    <TextField value={value} onChange={onChange} isInvalid={!!error} isRequired={required} type={type} maxLength={maxLength} className="w-full">
      <Label optional={!required}>{label}</Label>
      <div className="relative">
        <Input placeholder={placeholder} inputMode={inputMode} autoComplete={autoComplete} className={`w-full ${suffix ? 'pr-16' : ''}`} />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-subtle-2">{suffix}</span>}
      </div>
      {hint && !error && <Description>{hint}</Description>}
      {error && <FieldError>{error}</FieldError>}
    </TextField>
  );
}

export function LongText({ label, value, onChange, error, hint, required, rows = 6, maxLength, placeholder }: { label: string; value: string; onChange: (v: string) => void; error?: string | undefined; hint?: string; required?: boolean; rows?: number; maxLength?: number; placeholder?: string }) {
  return (
    <TextField value={value} onChange={onChange} isInvalid={!!error} isRequired={required} maxLength={maxLength} className="w-full">
      <Label>{label}</Label>
      <TextArea rows={rows} placeholder={placeholder} className="w-full" />
      {hint && !error && <Description>{hint}</Description>}
      {error && <FieldError>{error}</FieldError>}
    </TextField>
  );
}

export function Choice({
  label,
  value,
  onChange,
  options,
  error,
  hint,
  required,
  placeholder = ct('site.commun.choisir_court', 'Choisir'),
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
  error?: string | undefined;
  hint?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <Select value={value || null} onChange={(v) => onChange(v ? String(v) : '')} isInvalid={!!error} isRequired={required} placeholder={placeholder} className="w-full">
      <Label>{label}</Label>
      <Select.Trigger className="h-12">
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      {hint && !error && <Description>{hint}</Description>}
      {error && <FieldError>{error}</FieldError>}
      <Select.Popover>
        <ListBox>
          {options.map(([v, l]) => (
            <ListBox.Item key={v} id={v} textValue={l}>
              {l}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

/** Choix exclusif court en boutons (même rendu que les filtres de recherche). */
export function Segmented({ label, value, onChange, options, error }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; error?: string | undefined }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-[0.9375rem] font-semibold text-brand-ink">{label}</legend>
      <div role="radiogroup" onKeyDown={onRadioKeys} aria-label={label} aria-required aria-invalid={!!error} className="flex flex-wrap gap-2">
        {options.map(([v, l], i) => {
          const on = value === v;
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={radioTab(on, i, options.some(([x]) => x === value))}
              onClick={() => onChange(v)}
              className={`min-h-11 rounded-full border-[1.5px] px-[1.125rem] py-2 text-[0.9375rem] transition-colors ${on ? 'border-navy bg-navy font-semibold text-white' : 'border-line-strong bg-card font-medium text-ink hover:border-brand'}`}
            >
              {l}
            </button>
          );
        })}
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </fieldset>
  );
}

/** Case oui / non en bouton (caractéristiques). */
export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={() => onChange(!on)} className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-medium transition-colors ${on ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-card text-ink hover:border-line-strong'}`}>
      <span aria-hidden className={`flex size-5 shrink-0 items-center justify-center rounded-md border text-xs ${on ? 'border-brand bg-brand text-white' : 'border-line-strong bg-card'}`}>{on ? '✓' : ''}</span>
      {label}
    </button>
  );
}
