'use client';
import { ct } from '@/lib/content/current';

import { Description, ListBox, Select } from '@heroui/react';
import { FieldError } from '@/components/forms/field-error';
import { Label } from '@/components/ui/field-label';

/** Liste déroulante de formulaire (choix obligatoire), même rendu que les filtres du site. */
export function FieldSelect({
  label,
  value,
  onChange,
  options,
  description,
  isRequired = true,
  placeholder = ct('site.commun.choisir', 'Choisir…'),
  name,
}: {
  label: string;
  value: string | null;
  onChange: (v: string) => void;
  options: [string, string][];
  description?: string;
  isRequired?: boolean;
  placeholder?: string;
  name?: string;
}) {
  return (
    <Select value={value ?? null} onChange={(v) => v && onChange(String(v))} isRequired={isRequired} placeholder={placeholder} name={name} className="w-full">
      <Label optional={!isRequired}>{label}</Label>
      <Select.Trigger className="h-11">
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      {description && <Description>{description}</Description>}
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
