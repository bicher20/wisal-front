'use client';

import { Button, Checkbox, Description, FieldError, Form, Input, Label, TextField, toast } from '@heroui/react';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { formatMad } from '@/lib/transfer/labels';
import type { Valuation } from '@/lib/transfer/types';

const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').replace(/[^\d-]/g, '');
  return s ? Number(s) : undefined;
};

/** Estimation indicative d'un cabinet (coefficients réglés par l'équipe Wisal dans l'admin). */
export function ValuationForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [owned, setOwned] = useState(false);
  const run = useMutation({
    mutationFn: (b: Record<string, unknown>) => clientFetch<Valuation>('/api/transfer/valuation', { body: b }),
    onSuccess: () => setErrors({}),
    onError: (e) => {
      setErrors(fieldErrors(e));
      toast.danger(errorMessage(e));
    },
  });
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <Form
        validationErrors={errors}
        className="grid gap-4 rounded-[var(--radius)] border border-line bg-card p-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run.mutate({
            annualRevenue: num(f.get('annualRevenue')),
            annualProfit: num(f.get('annualProfit')),
            chairs: num(f.get('chairs')),
            yearsActive: num(f.get('yearsActive')),
            equipmentValue: num(f.get('equipmentValue')),
            premisesOwned: owned,
          });
        }}
      >
        <TextField name="annualRevenue" isRequired inputMode="numeric" className="sm:col-span-2">
          <Label>Chiffre d’affaires annuel (MAD)</Label>
          <Input placeholder="Ex. 1 200 000" />
          <Description>Moyenne des deux ou trois derniers exercices.</Description>
          <FieldError />
        </TextField>
        <TextField name="chairs" isRequired inputMode="numeric">
          <Label>Nombre de fauteuils</Label>
          <Input placeholder="Ex. 2" />
          <FieldError />
        </TextField>
        <TextField name="yearsActive" isRequired inputMode="numeric">
          <Label>Ancienneté du cabinet (années)</Label>
          <Input placeholder="Ex. 12" />
          <FieldError />
        </TextField>
        <TextField name="annualProfit" inputMode="numeric">
          <Label>Résultat annuel (MAD, facultatif)</Label>
          <Input />
          <FieldError />
        </TextField>
        <TextField name="equipmentValue" inputMode="numeric">
          <Label>Valeur du matériel (MAD, facultatif)</Label>
          <Input />
          <FieldError />
        </TextField>
        <Checkbox isSelected={owned} onChange={setOwned} className="sm:col-span-2">
          <Checkbox.Content className="text-sm text-ink">
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            Je suis propriétaire des murs
          </Checkbox.Content>
        </Checkbox>
        <Button type="submit" isPending={run.isPending} className="h-12 w-full bg-brand font-semibold text-white sm:col-span-2">Estimer</Button>
      </Form>
      <section aria-live="polite" className="rounded-[var(--radius)] border border-line bg-card p-5 lg:self-start">
        {run.data ? (
          <>
            <p className="text-sm text-subtle">Valeur indicative du cabinet</p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {formatMad(run.data.total.low)} <span className="text-subtle">à</span> {formatMad(run.data.total.high)}
            </p>
            <dl className="mt-4 grid gap-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-subtle">Clientèle et activité</dt><dd className="font-semibold text-ink">{formatMad(run.data.goodwill.low)} – {formatMad(run.data.goodwill.high)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-subtle">Matériel</dt><dd className="font-semibold text-ink">{formatMad(run.data.equipment)}</dd></div>
            </dl>
            {run.data.premisesNote && <p className="mt-3 text-sm text-subtle">{run.data.premisesNote}</p>}
            <p className="mt-4 rounded-xl bg-page p-3 text-xs text-subtle">{run.data.disclaimer}</p>
            <Link href="/transfer/ceder" className="mt-4 flex h-11 items-center justify-center rounded-xl bg-brand text-sm font-semibold text-white hover:bg-brand-ink">Être accompagné pour céder</Link>
          </>
        ) : (
          <>
            <p className="font-semibold text-ink">Votre estimation s’affiche ici</p>
            <p className="mt-1 text-sm text-subtle">Fourchette calculée à partir de ratios du marché. Elle ne remplace pas l’avis d’un expert-comptable ou d’un évaluateur.</p>
          </>
        )}
      </section>
    </div>
  );
}
