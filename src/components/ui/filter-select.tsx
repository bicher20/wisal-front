'use client';

import { ListBox, Select } from '@heroui/react';
import { Label } from '@/components/ui/field-label';

const ALL = '__all__';

/** Liste déroulante de filtre (HeroUI) : une option « tous » vide le filtre. Même rendu que les formulaires du site. */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
  className = '',
  required = false,
  optional = false,
  compact = false,
}: {
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
  options: [string, string][];
  allLabel: string;
  className?: string;
  /** Dans un formulaire : choix obligatoire (aria-required) ou champ marqué « (facultatif) ». Filtres : ni l'un ni l'autre. */
  required?: boolean;
  optional?: boolean;
  /** Barre d'outils du téléphone : libellé lu seulement, le choix affiché suffit à l'œil. */
  compact?: boolean;
}) {
  return (
    <Select value={value ?? ALL} onChange={(v) => onChange(!v || v === ALL ? null : String(v))} isRequired={required} className={`relative w-full min-w-0 ${className}`}>
      <Label optional={optional} className={compact ? 'sr-only' : 'text-xs font-medium text-subtle-2'}>{label}</Label>
      <Select.Trigger className="h-11">
        <Select.Value className="truncate" />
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
