'use client';

import { Button, FieldError, Form, Input, Label, TextField } from '@heroui/react';
import { useState } from 'react';
import { clientFetch } from '@/lib/api';
import { ACCOUNT_TYPES, errorMessage, fieldErrors } from '@/lib/auth';
import { AccountTypePicker, TermsCheckbox } from './register-flow';

export type GoogleProfile = { token: string; profile: { email: string; firstName: string | null; lastName: string | null } };

/** Premier passage avec Google : il manque le téléphone et le type de compte. */
export function GoogleComplete({ data, onDone }: { data: GoogleProfile; onDone: () => void }) {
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
            body: { token: data.token, firstName: f.firstName, lastName: f.lastName, phone: f.phone, accountType: type, organizationName: f.organizationName || undefined, city: f.city || undefined, acceptTerms: f.acceptTerms === 'on' },
          });
          onDone();
        } catch (err) {
          setErrors(fieldErrors(err));
          setError(errorMessage(err));
        } finally {
          setPending(false);
        }
      }}
    >
      <p className="rounded-xl bg-page p-3 text-sm text-subtle">Connecté avec Google : <strong className="text-ink">{data.profile.email}</strong>. Il reste quelques informations.</p>
      <AccountTypePicker value={type} onChange={setType} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="firstName" isRequired defaultValue={data.profile.firstName ?? ''} autoComplete="given-name">
          <Label>Prénom</Label>
          <Input />
          <FieldError />
        </TextField>
        <TextField name="lastName" isRequired defaultValue={data.profile.lastName ?? ''} autoComplete="family-name">
          <Label>Nom</Label>
          <Input />
          <FieldError />
        </TextField>
      </div>
      <TextField name="phone" isRequired type="tel" autoComplete="tel">
        <Label>Téléphone</Label>
        <Input placeholder="Ex. : 06 12 34 56 78" />
        <FieldError />
      </TextField>
      {orgLabel && (
        <TextField name="organizationName" isRequired>
          <Label>{orgLabel}</Label>
          <Input />
          <FieldError />
        </TextField>
      )}
      <TermsCheckbox />
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      <Button type="submit" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">Créer mon compte</Button>
    </Form>
  );
}
