'use client';

import { Button, Form } from '@heroui/react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { EmailField } from './email-field';
import { OtpField } from './otp-field';
import { PasswordField } from './password-field';

export function ForgotFlow() {
  const [step, setStep] = useState<'email' | 'reset' | 'done'>('email');
  // Email déjà saisi sur l'écran de connexion : repris pour ne pas le retaper
  const [email, setEmail] = useState(useSearchParams().get('email') ?? '');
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
        <PasswordField label="Nouveau mot de passe" autoComplete="new-password" minLength={10} description="10 caractères minimum, avec au moins une lettre et un chiffre." />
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
      <EmailField value={email} onChange={setEmail} label="Email du compte" />
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      <Button type="submit" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">Recevoir un code</Button>
      <Link href="/connexion" className="text-center text-sm font-semibold text-subtle hover:text-ink">Retour à la connexion</Link>
    </Form>
  );
}
