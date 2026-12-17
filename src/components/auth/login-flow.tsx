'use client';

import { Button, FieldError, Form, Input, Label, Link as HLink, TextField } from '@heroui/react';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage, safeNext } from '@/lib/auth';
import { GoogleButton } from './google-button';
import { GoogleComplete, type GoogleProfile } from './google-complete';
import { OtpField } from './otp-field';

type Step = { kind: 'credentials' } | { kind: 'email_otp' } | { kind: 'totp' } | { kind: 'verify_email' } | { kind: 'google'; data: GoogleProfile };

export function LoginFlow() {
  const router = useRouter();
  const suite = useSearchParams().get('suite');
  const next = safeNext(suite);
  const qc = useQueryClient();
  const [step, setStep] = useState<Step>({ kind: 'credentials' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const done = async () => {
    await qc.invalidateQueries({ queryKey: ['me'] });
    let target = next;
    if (!suite) {
      // Parcours dédié : les chercheurs d'emploi et étudiants arrivent dans leur espace emploi
      const me = await clientFetch<{ accountType?: string }>('/api/auth/me').catch(() => null);
      if (me?.accountType === 'candidate' || me?.accountType === 'student') target = '/espace/career';
    }
    router.replace(target);
    router.refresh();
  };

  const run = async (fn: () => Promise<void>) => {
    setPending(true);
    setError(null);
    setInfo(null);
    try {
      await fn();
    } catch (e) {
      if (e instanceof ApiError && e.code === 'EMAIL_NOT_VERIFIED') {
        await clientFetch('/api/auth/resend-verification', { body: { email } }).catch(() => undefined);
        setStep({ kind: 'verify_email' });
        setInfo('Votre adresse n’est pas encore confirmée : nous venons de vous envoyer un code.');
      } else setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  };

  const submitCode = (value = code) =>
    run(async () => {
      if (step.kind === 'verify_email') await clientFetch('/api/auth/verify-email', { body: { email, code: value } });
      else await clientFetch('/api/auth/login/verify', { body: { code: value } });
      await done();
    });

  const onGoogle = (credential: string) =>
    run(async () => {
      const r = await clientFetch<{ step?: string; token?: string; profile?: GoogleProfile['profile'] }>('/api/auth/google', { body: { credential } });
      if (r.step === 'complete_profile' && r.token && r.profile) setStep({ kind: 'google', data: { token: r.token, profile: r.profile } });
      else await done();
    });

  if (step.kind === 'google') return <GoogleComplete data={step.data} onDone={done} />;

  if (step.kind !== 'credentials')
    return (
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submitCode();
        }}
      >
        <p className="text-sm text-subtle">
          {step.kind === 'totp' ? 'Saisissez le code affiché par votre application d’authentification (ou un code de secours).' : (
            <>Code envoyé à <strong className="text-ink">{email}</strong>. Il est valable 10 minutes.</>
          )}
        </p>
        {info && <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">{info}</p>}
        {step.kind === 'totp' ? (
          <TextField value={code} onChange={setCode} isRequired autoFocus>
            <Label>Code de sécurité</Label>
            <Input inputMode="text" autoComplete="one-time-code" />
          </TextField>
        ) : (
          <OtpField value={code} onChange={setCode} onComplete={(v) => void submitCode(v)} />
        )}
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <Button type="submit" isPending={pending} isDisabled={code.length < 6} className="h-12 w-full bg-brand font-semibold text-white">Valider</Button>
        <div className="flex justify-between text-sm">
          <button type="button" className="font-semibold text-subtle hover:text-ink" onClick={() => { setStep({ kind: 'credentials' }); setCode(''); setError(null); }}>
            Retour
          </button>
          {step.kind !== 'totp' && (
            <button
              type="button"
              className="font-semibold text-brand-ink hover:underline"
              onClick={() =>
                run(async () => {
                  await clientFetch(step.kind === 'verify_email' ? '/api/auth/resend-verification' : '/api/auth/login/resend', { body: step.kind === 'verify_email' ? { email } : {} });
                  setInfo('Nouveau code envoyé.');
                })
              }
            >
              Renvoyer le code
            </button>
          )}
        </div>
      </form>
    );

  return (
    <>
      <GoogleButton onCredential={onGoogle} />
      <Form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const r = await clientFetch<{ step?: 'email_otp' | 'totp' }>('/api/auth/login', { body: { email, password } });
            if (r.step) {
              setCode('');
              setStep({ kind: r.step });
            } else await done();
          });
        }}
      >
        <TextField value={email} onChange={setEmail} name="email" type="email" isRequired autoComplete="email" className="w-full">
          <Label>Email</Label>
          <Input placeholder="vous@exemple.ma" />
          <FieldError />
        </TextField>
        <TextField value={password} onChange={setPassword} name="password" type="password" isRequired autoComplete="current-password" className="w-full">
          <div className="flex items-center justify-between">
            <Label>Mot de passe</Label>
            <HLink href="/mot-de-passe-oublie" className="text-sm font-semibold text-brand-ink">Mot de passe oublié ?</HLink>
          </div>
          <Input />
          <FieldError />
        </TextField>
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <Button type="submit" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">Se connecter</Button>
      </Form>
      <p className="mt-6 text-center text-sm text-subtle">
        Pas encore de compte ?{' '}
        <Link href={`/inscription${next !== '/espace' ? `?suite=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-brand-ink hover:underline">Créer un compte gratuit</Link>
      </p>
    </>
  );
}
