'use client';

import { Label, ListBox, Select } from '@heroui/react';

const ALL = '__all__';

/** Liste déroulante de filtre (HeroUI) : une option « tous » vide le filtre. Même rendu que les formulaires du site. */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
  className = '',
}: {
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
  options: [string, string][];
  allLabel: string;
  className?: string;
}) {
  return (
    <Select value={value ?? ALL} onChange={(v) => onChange(!v || v === ALL ? null : String(v))} className={`w-full ${className}`}>
      <Label className="text-xs font-medium text-subtle-2">{label}</Label>
      <Select.Trigger className="h-11">
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {[[ALL, allLabel] as [string, string], ...options].map(([v, l]) => (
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
