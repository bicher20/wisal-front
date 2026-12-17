'use client';

import { Button, Description, FieldError, Form, Input, Label, TextField } from '@heroui/react';
import Link from 'next/link';
import { useState } from 'react';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { OtpField } from './otp-field';

export function ForgotFlow() {
  const [step, setStep] = useState<'email' | 'reset' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    setPending(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setErrors(fieldErrors(e));
      setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  };

  if (step === 'done')
    return (
      <div className="flex flex-col gap-4" role="status">
        <p className="text-ink">Votre mot de passe a été modifié. Toutes vos sessions ouvertes ont été fermées par sécurité.</p>
        <Link href="/connexion" className="flex h-12 items-center justify-center rounded-xl bg-brand font-semibold text-white">Se connecter</Link>
      </div>
    );

  if (step === 'reset')
    return (
      <Form
        validationErrors={errors}
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          const password = String(new FormData(e.currentTarget).get('password') ?? '');
          void run(async () => {
            await clientFetch('/api/auth/reset-password', { body: { email, code, password } });
            setStep('done');
          });
        }}
      >
        <p className="text-sm text-subtle">Si un compte existe pour <strong className="text-ink">{email}</strong>, un code vient d’y être envoyé.</p>
        <OtpField value={code} onChange={setCode} />
        <TextField name="password" type="password" isRequired minLength={10} autoComplete="new-password">
          <Label>Nouveau mot de passe</Label>
          <Input />
          <Description>10 caractères minimum, avec au moins une lettre et un chiffre.</Description>
          <FieldError />
        </TextField>
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <Button type="submit" isPending={pending} isDisabled={code.length < 6} className="h-12 w-full bg-brand font-semibold text-white">Changer le mot de passe</Button>
      </Form>
    );

  return (
    <Form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          await clientFetch('/api/auth/forgot-password', { body: { email } });
          setStep('reset');
        });
      }}
    >
      <TextField value={email} onChange={setEmail} type="email" isRequired autoComplete="email">
        <Label>Email du compte</Label>
        <Input placeholder="vous@exemple.ma" />
        <FieldError />
      </TextField>
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      <Button type="submit" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">Recevoir un code</Button>
      <Link href="/connexion" className="text-center text-sm font-semibold text-subtle hover:text-ink">Retour à la connexion</Link>
    </Form>
  );
}
