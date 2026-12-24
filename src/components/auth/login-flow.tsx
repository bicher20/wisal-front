'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Form, Input, Link as HLink, TextField } from '@heroui/react';
import { Label } from '@/components/ui/field-label';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { leaveInvitation } from '@/lib/invitation';
import { forgetSession } from '@/lib/session';
import { errorMessage, safeNext } from '@/lib/auth';
import { GoogleButton } from './google-button';
import { termsHref } from './terms-acceptance';
import { GoogleComplete, type GoogleProfile } from './google-complete';
import { EmailField } from './email-field';
import { OtpField } from './otp-field';
import { PasswordField } from './password-field';

type Step = { kind: 'credentials' } | { kind: 'email_otp' } | { kind: 'totp' } | { kind: 'verify_email' } | { kind: 'login_code' } | { kind: 'google'; data: GoogleProfile };

/** Délai avant de pouvoir redemander un code (identique au délai anti-spam de l'API). */
const RESEND_DELAY_SEC = 60;
const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** « Renvoyer le code » avec compte à rebours (Slack, Notion) : évite les clics qui ne renverraient rien. */
function ResendButton({ onResend, startedAt }: { onResend: () => void; startedAt: number }) {
  const { t: tf } = useDictionary();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, RESEND_DELAY_SEC - Math.floor((now - startedAt) / 1000));
  return (
    <button type="button" disabled={left > 0} className="min-h-11 font-semibold text-brand-ink hover:underline disabled:cursor-default disabled:font-normal disabled:text-subtle disabled:no-underline" onClick={onResend} data-testid="resend-code">
      {left > 0 ? tf('form.compte.renvoyer_le_code_dans', 'Renvoyer le code dans {secondes} s', { secondes: left }) : tf('form.compte.renvoyer_le_code', 'Renvoyer le code')}
    </button>
  );
}

export function LoginFlow() {
  const { t: tf } = useDictionary();
  const router = useRouter();
  const params = useSearchParams();
  const suite = params.get('suite');
  const next = safeNext(suite);
  // Lien des e-mails de réactivation : adresse pré-remplie et connexion par code mise en avant (un clic, sans mot de passe)
  const presetEmail = params.get('email') ?? '';
  const quickCode = params.get('methode') === 'code' && looksLikeEmail(presetEmail);
  const qc = useQueryClient();
  const [step, setStep] = useState<Step>({ kind: 'credentials' });
  const [email, setEmail] = useState(presetEmail);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sentAt, setSentAt] = useState(0);

  const done = async () => {
    // Un autre compte était ouvert : oublié tout de suite, même si la lecture du nouveau échoue
    forgetSession(qc);
    leaveInvitation(next);
    await qc.invalidateQueries({ queryKey: ['me'] });
    let target = next;
    const me = await clientFetch<{ accountType?: string; termsRequired?: boolean }>('/api/auth/me').catch(() => null);
    // Parcours dédié : les chercheurs d'emploi et étudiants arrivent dans leur espace emploi
    if (!suite && (me?.accountType === 'candidate' || me?.accountType === 'student')) target = '/espace/career';
    // #59 : compte créé par l'équipe ou nouvelle version des conditions → acceptation d'abord, puis la page demandée
    if (me?.termsRequired) target = termsHref(target);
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
        setSentAt(Date.now());
        setStep({ kind: 'verify_email' });
        setInfo(tf('form.compte.votre_adresse_n_est_pas_encore_confirmee', 'Votre adresse n’est pas encore confirmée : nous venons de vous envoyer un code.'));
      } else setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  };

  const submitCode = (value = code) =>
    run(async () => {
      if (step.kind === 'verify_email') await clientFetch('/api/auth/verify-email', { body: { email, code: value } });
      else if (step.kind === 'login_code') {
        const r = await clientFetch<{ step?: 'totp' }>('/api/auth/login/code/verify', { body: { email, code: value } });
        // Équipe Wisal : le code de l'application d'authentification reste exigé
        if (r.step === 'totp') {
          setCode('');
          setStep({ kind: 'totp' });
          return;
        }
      } else await clientFetch('/api/auth/login/verify', { body: { code: value } });
      await done();
    });

  /** « Recevoir un code par e-mail » : connexion sans mot de passe (Notion, Slack, Medium). */
  const requestCode = () =>
    run(async () => {
      if (!looksLikeEmail(email)) {
        setError(tf('form.compte.saisissez_votre_adresse_email_pour', 'Saisissez votre adresse email pour recevoir un code.'));
        return;
      }
      await clientFetch('/api/auth/login/code', { body: { email } });
      setCode('');
      setSentAt(Date.now());
      setStep({ kind: 'login_code' });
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
          {step.kind === 'totp' ? tf('form.compte.saisissez_le_code_affiche_par_votre', 'Saisissez le code affiché par votre application d’authentification (ou un code de secours).') : step.kind === 'login_code' ? (
            <>{tf('form.compte.si_un_compte_existe_pour', 'Si un compte existe pour')}{' '}<strong className="text-ink">{email}</strong>{tf('form.compte.un_code_de_connexion_vient_d_y_etre', ', un code de connexion vient d’y être envoyé. Il est valable 10 minutes ; pensez aux courriers indésirables. Vous pouvez aussi le coller.')}</>
          ) : (
            <>{tf('form.compte.code_envoye_a', 'Code envoyé à')}{' '}<strong className="text-ink">{email}</strong>{tf('form.compte.il_est_valable_10_minutes', '. Il est valable 10 minutes.')}</>
          )}
        </p>
        {info && <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">{info}</p>}
        {step.kind === 'totp' ? (
          <TextField
            value={code}
            onChange={(v) => {
              setCode(v);
              // parcours-15 : code à 6 chiffres de l'application validé dès la saisie (un code de secours garde « Valider »)
              if (/^\d{6}$/.test(v.trim()) && !pending) void submitCode(v.trim());
            }}
            isRequired
            autoFocus
          >
            <Label>{tf('form.compte.code_de_securite', 'Code de sécurité')}</Label>
            <Input inputMode="text" autoComplete="one-time-code" />
          </TextField>
        ) : (
          <OtpField value={code} onChange={setCode} onComplete={(v) => void submitCode(v)} />
        )}
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <Button type="submit" isPending={pending} isDisabled={code.length < 6} className="h-12 w-full bg-brand font-semibold text-white">{tf('form.compte.valider', 'Valider')}</Button>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <button type="button" className="min-h-11 font-semibold text-subtle hover:text-ink" onClick={() => { setStep({ kind: 'credentials' }); setCode(''); setError(null); setInfo(null); }}>
            {step.kind === 'login_code' ? tf('form.compte.utiliser_mon_mot_de_passe', 'Utiliser mon mot de passe') : tf('form.compte.retour', 'Retour')}
          </button>
          {step.kind !== 'totp' && (
            <ResendButton
              key={sentAt}
              startedAt={sentAt}
              onResend={() =>
                run(async () => {
                  if (step.kind === 'login_code') await clientFetch('/api/auth/login/code', { body: { email } });
                  else await clientFetch(step.kind === 'verify_email' ? '/api/auth/resend-verification' : '/api/auth/login/resend', { body: step.kind === 'verify_email' ? { email } : {} });
                  setSentAt(Date.now());
                  setInfo(tf('form.compte.nouveau_code_envoye', 'Nouveau code envoyé.'));
                })
              }
            />
          )}
        </div>
      </form>
    );

  return (
    <>
      {quickCode && email === presetEmail && (
        <section aria-labelledby="quick-code" className="mb-6 rounded-[var(--radius)] border border-brand/40 bg-card p-4" data-testid="quick-code">
          <h2 id="quick-code" className="font-semibold text-brand-ink">{tf('site.compte.reconnectez_vous_en_un_clic', 'Reconnectez-vous en un clic')}</h2>
          <p className="mt-1 text-sm text-subtle">{tf('site.compte.recevez_un_code_a', 'Recevez un code à') + ' '}<strong className="text-ink">{presetEmail}</strong>{tf('site.compte.sans_mot_de_passe', ', sans mot de passe.')}</p>
          <Button type="button" isPending={pending} onPress={() => void requestCode()} className="mt-3 h-12 w-full bg-brand font-semibold text-white">
            {tf('site.compte.recevoir_mon_code', 'Recevoir mon code')}</Button>
        </section>
      )}
      <GoogleButton onCredential={onGoogle} />
      <Form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const r = await clientFetch<{ step?: 'email_otp' | 'totp' }>('/api/auth/login', { body: { email, password } });
            if (r.step) {
              setCode('');
              setSentAt(Date.now());
              setStep({ kind: r.step });
            } else await done();
          });
        }}
      >
        <EmailField value={email} onChange={setEmail} className="w-full" />
        <PasswordField
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          className="w-full"
          description={tf('site.compte.nouvel_appareil_code_email', 'Sur un nouvel appareil, un code de confirmation vous est aussi envoyé par e-mail.')}
          labelExtra={<HLink href={`/mot-de-passe-oublie${email ? `?email=${encodeURIComponent(email)}` : ''}`} className="py-2 text-sm font-semibold text-brand-ink">{tf('form.compte.mot_de_passe_oublie', 'Mot de passe oublié ?')}</HLink>}
        />
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <Button type="submit" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">{tf('form.compte.se_connecter', 'Se connecter')}</Button>
        <div className="flex items-center gap-3 text-xs text-subtle" aria-hidden="true">
          <span className="h-px flex-1 bg-line" />{tf('form.compte.ou', 'ou')}<span className="h-px flex-1 bg-line" />
        </div>
        <Button type="button" variant="outline" isDisabled={pending} onPress={() => void requestCode()} className="h-12 w-full bg-card font-semibold" data-testid="login-code">
          {tf('form.compte.recevoir_un_code_par_e_mail', 'Recevoir un code par e-mail')}</Button>
        <p className="-mt-2 text-center text-xs text-subtle">{tf('form.compte.sans_mot_de_passe_un_code_a_6_chiffres', 'Sans mot de passe : un code à 6 chiffres arrive dans votre boîte mail.')}</p>
      </Form>
      <p className="mt-6 text-center text-sm text-subtle">
        {tf('form.compte.pas_encore_de_compte', 'Pas encore de compte ?')}{' '}
        <Link href={`/inscription${next !== '/espace' ? `?suite=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-brand-ink hover:underline">{tf('form.compte.creer_un_compte_gratuit', 'Créer un compte gratuit')}</Link>
      </p>
    </>
  );
}
