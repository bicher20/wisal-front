'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Checkbox, Description, Input, TextField, toast } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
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
  const { t: tf } = useDictionary();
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
        saisie={{ nom: 'estimation', pour: null }}
        validationErrors={errors}
        className="grid gap-4 rounded-[var(--radius)] shadow-card bg-card p-5 sm:grid-cols-2"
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
          <Label>{tf('form.cession.chiffre_d_affaires_annuel_mad', 'Chiffre d’affaires annuel (MAD)')}</Label>
          <Input placeholder={tf('form.cession.ex_1_200_000', 'Ex. 1 200 000')} />
          <Description>{tf('form.cession.moyenne_des_deux_ou_trois_derniers', 'Moyenne des deux ou trois derniers exercices.')}</Description>
          <FieldError />
        </TextField>
        <TextField name="chairs" isRequired inputMode="numeric">
          <Label>{tf('form.cession.nombre_de_fauteuils', 'Nombre de fauteuils')}</Label>
          <Input placeholder={tf('form.cession.ex_2', 'Ex. 2')} />
          <FieldError />
        </TextField>
        <TextField name="yearsActive" isRequired inputMode="numeric">
          <Label>{tf('form.cession.anciennete_du_cabinet_annees', 'Ancienneté du cabinet (années)')}</Label>
          <Input placeholder={tf('form.cession.ex_12', 'Ex. 12')} />
          <FieldError />
        </TextField>
        <TextField name="annualProfit" inputMode="numeric">
          <Label>{tf('form.cession.resultat_annuel_mad_facultatif', 'Résultat annuel (MAD, facultatif)')}</Label>
          <Input />
          <FieldError />
        </TextField>
        <TextField name="equipmentValue" inputMode="numeric">
          <Label>{tf('form.cession.valeur_du_materiel_mad_facultatif', 'Valeur du matériel (MAD, facultatif)')}</Label>
          <Input />
          <FieldError />
        </TextField>
        <Checkbox isSelected={owned} onChange={setOwned} className="sm:col-span-2">
          <Checkbox.Content className="text-sm text-ink">
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            {tf('form.cession.je_suis_proprietaire_des_murs', 'Je suis propriétaire des murs')}</Checkbox.Content>
        </Checkbox>
        <Button type="submit" isPending={run.isPending} className="h-12 w-full bg-brand font-semibold text-white sm:col-span-2">{tf('form.cession.estimer', 'Estimer')}</Button>
      </Form>
      <section aria-live="polite" className="rounded-[var(--radius)] shadow-card bg-card p-5 lg:self-start">
        {run.data ? (
          <>
            <p className="text-sm text-subtle">{tf('form.cession.valeur_indicative_du_cabinet', 'Valeur indicative du cabinet')}</p>
            <p className="mt-1 font-display text-3xl font-bold text-ink">
              {formatMad(run.data.total.low)} <span className="text-subtle">à</span> {formatMad(run.data.total.high)}
            </p>
            <dl className="mt-4 grid gap-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-subtle">{tf('form.cession.clientele_et_activite', 'Clientèle et activité')}</dt><dd className="font-semibold text-ink">{formatMad(run.data.goodwill.low)} – {formatMad(run.data.goodwill.high)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-subtle">{tf('form.cession.materiel', 'Matériel')}</dt><dd className="font-semibold text-ink">{formatMad(run.data.equipment)}</dd></div>
            </dl>
            {run.data.premisesNote && <p className="mt-3 text-sm text-subtle">{run.data.premisesNote}</p>}
            <p className="mt-4 rounded-xl bg-page p-3 text-xs text-subtle">{run.data.disclaimer}</p>
            <Link href="/transfer/ceder" className="mt-4 flex h-11 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white hover:bg-brand-hover">{tf('form.cession.etre_accompagne_pour_ceder', 'Être accompagné pour céder')}</Link>
          </>
        ) : (
          <>
            <p className="font-semibold text-ink">{tf('form.cession.votre_estimation_s_affiche_ici', 'Votre estimation s’affiche ici')}</p>
            <p className="mt-1 text-sm text-subtle">{tf('form.cession.fourchette_calculee_a_partir_de_ratios', 'Fourchette calculée à partir de ratios du marché. Elle ne remplace pas l’avis d’un expert-comptable ou d’un évaluateur.')}</p>
          </>
        )}
      </section>
    </div>
  );
}
