'use client';

import { Description, Input, ListBox, Select, TextField } from '@heroui/react';
import { FieldError } from '@/components/forms/field-error';
import { Label } from '@/components/ui/field-label';
import type { Reperes } from '@/lib/cabinet/types';
import { useCities, useDictionary } from '@/lib/content/use-dictionary';
import { formatNumber } from '@/lib/format';

const AUCUN = '__aucun__';

/** Liste facultative : une première option la laisse vide. */
export function ListeFacultative({ label, value, onChange, options, vide, name, facultatif = true }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; vide: string; name: string; facultatif?: boolean }) {
  return (
    <Select value={value || AUCUN} onChange={(v) => onChange(!v || v === AUCUN ? '' : String(v))} name={name} className="w-full min-w-0">
      <Label optional={facultatif}>{label}</Label>
      <Select.Trigger className="h-12">
        <Select.Value className="truncate" />
        <Select.Indicator />
      </Select.Trigger>
      <FieldError />
      <Select.Popover>
        <ListBox>
          {[[AUCUN, vide] as [string, string], ...options].map(([v, l]) => (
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

/** Bornes de l'API, dites pendant la saisie plutôt qu'après l'envoi. */
export const BORNES = { chairs: [1, 50], surfaceM2: [10, 5000], budgetMad: [0, 1_000_000_000] } as const;
const chiffres = (v: string, max: number) => v.replace(/\D/g, '').slice(0, max);

/** Repères du projet, tous facultatifs et vides au départ : à la création comme sur la page du projet. */
export function ChampsReperes({ value, onChange, nomRequis = false }: { value: Reperes; onChange: (r: Reperes) => void; nomRequis?: boolean }) {
  const { t: tf } = useDictionary();
  const villes = useCities();
  const borne = (k: keyof typeof BORNES) => (v: string) => {
    const [min, max] = BORNES[k];
    return !v || (Number(v) >= min && Number(v) <= max) ? null : tf('projet.repere.hors_bornes', 'Indiquez un nombre entre {min} et {max}.', { min: formatNumber(min), max: formatNumber(max) });
  };
  const set = (k: keyof Reperes) => (v: string) => onChange({ ...value, [k]: v });
  // Ville retirée de la liste depuis : elle reste affichée, jamais remplacée en silence
  const options = value.city && !villes.includes(value.city) ? [value.city, ...villes] : villes;
  return (
    <div className="grid items-start gap-4 sm:grid-cols-2">
      <ListeFacultative name="city" label={tf('projet.repere.ville', 'Ville')} value={value.city} onChange={set('city')} options={options.map((c) => [c, c])} vide={tf('projet.repere.ville_vide', 'Pas encore choisie')} />
      <TextField name="chairs" validate={borne('chairs')} value={value.chairs} onChange={(v) => set('chairs')(chiffres(v, 2))}>
        <Label optional>{tf('projet.repere.fauteuils', 'Fauteuils')}</Label>
        <Input inputMode="numeric" autoComplete="off" />
        <FieldError />
      </TextField>
      <TextField name="surfaceM2" validate={borne('surfaceM2')} value={value.surfaceM2} onChange={(v) => set('surfaceM2')(chiffres(v, 4))}>
        <Label optional>{tf('projet.repere.surface_m2', 'Surface (m²)')}</Label>
        <Input inputMode="numeric" autoComplete="off" />
        <FieldError />
      </TextField>
      <TextField name="budgetMad" validate={borne('budgetMad')} value={value.budgetMad} onChange={(v) => set('budgetMad')(chiffres(v, 10))}>
        <Label optional>{tf('projet.repere.budget_mad', 'Budget total (MAD)')}</Label>
        <Input inputMode="numeric" autoComplete="off" />
        {value.budgetMad.length > 3 && <Description className="text-sm">{tf('projet.repere.budget_lu', 'Soit {montant} MAD', { montant: formatNumber(Number(value.budgetMad)) })}</Description>}
        <FieldError />
      </TextField>
      <TextField name="openingDate" type="date" value={value.openingDate} onChange={set('openingDate')}>
        <Label optional>{tf('projet.repere.ouverture_souhaitee', 'Ouverture souhaitée')}</Label>
        <Input />
        <FieldError />
      </TextField>
      <TextField name="name" value={value.name} onChange={set('name')} maxLength={120} isRequired={nomRequis}>
        <Label optional={!nomRequis}>{tf('projet.repere.nom', 'Nom du projet')}</Label>
        <Input autoComplete="off" />
        {!nomRequis && <Description className="text-sm">{tf('projet.repere.nom_aide', 'Laissé vide, nous le composons avec le type et la ville.')}</Description>}
        <FieldError />
      </TextField>
    </div>
  );
}
