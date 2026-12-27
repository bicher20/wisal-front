'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Input, TextField } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { useState } from 'react';
import { clientFetch } from '@/lib/api';
import { ACCOUNT_TYPES, errorMessage, fieldErrors, orgOptional } from '@/lib/auth';
import { AccountTypePicker, OrganizationField, TermsNotice } from './register-flow';

export type GoogleProfile = { token: string; profile: { email: string; firstName: string | null; lastName: string | null } };

/** Premier passage avec Google : il manque le téléphone et le type de compte. */
export function GoogleComplete({ data, onDone }: { data: GoogleProfile; onDone: (withOrg: boolean, accountType: string) => void }) {
  const { t: tf } = useDictionary();
  const [type, setType] = useState('practitioner');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const orgLabel = ACCOUNT_TYPES.find((t) => t.value === type)?.org;
  return (
    <Form
      validationErrors={errors}
      className="flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        setPending(true);
        setError(null);
        try {
          await clientFetch('/api/auth/google/complete', {
            body: { token: data.token, firstName: f.firstName, lastName: f.lastName, phone: f.phone, accountType: type, organizationName: f.organizationName?.trim() || undefined, city: f.city || undefined },
          });
          onDone(!!f.organizationName?.trim(), type);
        } catch (err) {
          setErrors(fieldErrors(err));
          setError(errorMessage(err));
        } finally {
          setPending(false);
        }
      }}
    >
      <p className="rounded-xl bg-page p-3 text-sm text-subtle">{tf('form.compte.connecte_avec_google', 'Connecté avec Google :')}{' '}<strong className="text-ink">{data.profile.email}</strong>{tf('form.compte.il_reste_quelques_informations', '. Il reste quelques informations.')}</p>
      <AccountTypePicker value={type} onChange={setType} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="firstName" isRequired defaultValue={data.profile.firstName ?? ''} autoComplete="given-name">
          <Label>{tf('form.compte.prenom', 'Prénom')}</Label>
          <Input />
          <FieldError />
        </TextField>
        <TextField name="lastName" isRequired defaultValue={data.profile.lastName ?? ''} autoComplete="family-name">
          <Label>{tf('form.compte.nom', 'Nom')}</Label>
          <Input />
          <FieldError />
        </TextField>
      </div>
      <TextField name="phone" isRequired type="tel" autoComplete="tel">
        <Label>{tf('form.compte.telephone', 'Téléphone')}</Label>
        <Input placeholder={tf('form.compte.ex_06_12_34_56_78', 'Ex. : 06 12 34 56 78')} />
        <FieldError />
      </TextField>
      {orgLabel && <OrganizationField label={orgLabel} optional={orgOptional(type)} />}
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      <Button type="submit" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">{tf('form.compte.creer_mon_compte', 'Créer mon compte')}</Button>
      <TermsNotice />
    </Form>
  );
}
