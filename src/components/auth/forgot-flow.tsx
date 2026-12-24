'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button } from '@heroui/react';
import { Form } from '@/components/forms/form';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { EmailField } from './email-field';
import { OtpField } from './otp-field';
import { PasswordField } from './password-field';

export function ForgotFlow() {
  const { t: tf } = useDictionary();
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
        <p className="text-ink">{tf('form.compte.votre_mot_de_passe_a_ete_modifie_toutes', 'Votre mot de passe a été modifié. Toutes vos sessions ouvertes ont été fermées par sécurité.')}</p>
        <Link href="/connexion" className="flex h-12 items-center justify-center rounded-full bg-brand font-semibold text-white">{tf('form.compte.se_connecter', 'Se connecter')}</Link>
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
        <p className="text-sm text-subtle">{tf('form.compte.si_un_compte_existe_pour', 'Si un compte existe pour')}{' '}<strong className="text-ink">{email}</strong>{tf('form.compte.un_code_vient_d_y_etre_envoye', ', un code vient d’y être envoyé.')}</p>
        <OtpField value={code} onChange={setCode} />
        <PasswordField label={tf('form.compte.nouveau_mot_de_passe', 'Nouveau mot de passe')} autoComplete="new-password" minLength={10} description={tf('form.compte.10_caracteres_minimum_avec_au_moins_une', '10 caractères minimum, avec au moins une lettre et un chiffre.')} />
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <Button type="submit" isPending={pending} isDisabled={code.length < 6} className="h-12 w-full bg-brand font-semibold text-white">{tf('form.compte.changer_le_mot_de_passe', 'Changer le mot de passe')}</Button>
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
      <EmailField value={email} onChange={setEmail} label={tf('form.compte.email_du_compte', 'Email du compte')} />
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      <Button type="submit" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">{tf('form.compte.recevoir_un_code', 'Recevoir un code')}</Button>
      <Link href="/connexion" className="text-center text-sm font-semibold text-subtle hover:text-ink">{tf('form.compte.retour_a_la_connexion', 'Retour à la connexion')}</Link>
    </Form>
  );
}
