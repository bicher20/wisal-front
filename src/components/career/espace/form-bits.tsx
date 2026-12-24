'use client';
import { ct } from '@/lib/content/current';

import { Checkbox, ListBox, Select } from '@heroui/react';
import { FieldError } from '@/components/forms/field-error';
import { Label } from '@/components/ui/field-label';

/** Liste déroulante de formulaire (valeur obligatoire, sans option « tous »). */
export function FormSelect({
  label,
  value,
  onChange,
  options,
  placeholder = ct('site.commun.choisir', 'Choisir…'),
  isRequired,
  name,
}: {
  label: string;
  value: string | null;
  onChange: (v: string) => void;
  options: [string, string][];
  placeholder?: string;
  isRequired?: boolean;
  name?: string;
}) {
  return (
    <Select value={value} onChange={(v) => v && onChange(String(v))} placeholder={placeholder} isRequired={isRequired} name={name} className="w-full">
      <Label optional={!isRequired}>{label}</Label>
      <Select.Trigger className="h-11">
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <FieldError />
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

/** Choix multiple en puces (contrats, spécialités, langues, avantages). */
export function ChipChoice({ label, options, value, onChange, max }: { label: string; options: [string, string][]; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([k, l]) => {
          const on = value.includes(k);
          const full = !on && max !== undefined && value.length >= max;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              disabled={full}
              onClick={() => onChange(on ? value.filter((x) => x !== k) : [...value, k])}
              className={`h-9 rounded-full border px-3 text-sm font-medium transition-colors disabled:opacity-40 ${on ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-card text-subtle hover:text-ink'}`}
            >
              {l}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Toggle({ isSelected, onChange, children }: { isSelected: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <Checkbox isSelected={isSelected} onChange={onChange}>
      <Checkbox.Content className="items-start text-sm text-ink">
        <Checkbox.Control className="mt-0.5">
          <Checkbox.Indicator />
        </Checkbox.Control>
        {children}
      </Checkbox.Content>
    </Checkbox>
  );
}

/** Méta Career côté navigateur (libellés), partagée par toutes les pages de l'espace. */
export const RECRUITER_TYPES = new Set(['practitioner', 'lab', 'supplier', 'training_org']);
