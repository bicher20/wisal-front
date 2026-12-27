'use client';


import { Button, Description, Input, ListBox, Select, TextField } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Fragment, useState } from 'react';
import { clientFetch } from '@/lib/api';
import { leaveInvitation } from '@/lib/invitation';
import { forgetSession, useHydrated } from '@/lib/session';
import { ACCOUNT_TYPES, errorMessage, fieldErrors, landingFor, orgOptional, safeNext, visibleAccountTypes } from '@/lib/auth';
import { GoogleButton } from './google-button';
import { GoogleComplete, type GoogleProfile } from './google-complete';
import { EmailField } from './email-field';
import { OtpField } from './otp-field';
import { PasswordField } from './password-field';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Type de compte : liste déroulante (avec une courte explication sous chaque choix). */
export function AccountTypePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t: tf } = useDictionary();
  const current = ACCOUNT_TYPES.find((t) => t.value === value);
  // Options masquées par l'équipe : connues du serveur, pas encore du navigateur. Avant l'hydratation, le seul choix en cours
  const types = useHydrated() || !current ? visibleAccountTypes() : [current];
  return (
    <Select value={value} onChange={(v) => v && onChange(String(v))} name="accountType" isRequired className="w-full" placeholder={tf('form.compte.choisissez_votre_profil', 'Choisissez votre profil')}>
      <Label>{tf('form.compte.vous_etes', 'Vous êtes')}</Label>
      <Select.Trigger className="h-12">
        <Select.Value>{({ defaultChildren, isPlaceholder }) => (isPlaceholder || !current ? defaultChildren : current.label)}</Select.Value>
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {types.map((t) => (
            <ListBox.Item key={t.value} id={t.value} textValue={t.label}>
              <span className="flex flex-col py-0.5">
                <span className="text-sm font-semibold text-ink">{t.label}</span>
                <span className="text-sm text-subtle">{t.hint}</span>
              </span>
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

/** Nom de la structure. Facultatif pour un praticien : l'aide dit quoi faire quand il n'y a pas encore de cabinet. */
export function OrganizationField({ label, optional, defaultValue }: { label: string; optional: boolean; defaultValue?: string | undefined }) {
  const { t: tf } = useDictionary();
  return (
    <TextField name="organizationName" isRequired={!optional} defaultValue={defaultValue ?? ''}>
      <Label optional={optional}>{label}</Label>
      <Input autoComplete="organization" />
      {optional && <Description>{tf('form.compte.pas_encore_de_cabinet', 'Pas encore de cabinet ? Laissez vide : vous l’ajouterez plus tard dans votre espace.')}</Description>}
      <FieldError />
    </TextField>
  );
}

/**
 * Mention sous le bouton de création de compte (décision du 18/12/2026, remplace la case à cocher) :
 * créer son compte vaut acceptation ; l'API enregistre la date et la version des textes. Pratique d'Airbnb et Doctolib.
 */
export function TermsNotice() {
  // Texte modifiable dans l'admin (Libellés et listes > Inscription) ; {conditions} et {confidentialite} deviennent les liens
  const { t } = useDictionary();
  const links: Record<string, React.ReactNode> = {
    conditions: <Link key="c" href="/conditions" target="_blank" className="font-semibold text-ink underline">{t('inscription.lien_conditions', 'conditions générales')}</Link>,
    confidentialite: <Link key="p" href="/confidentialite" target="_blank" className="font-semibold text-ink underline">{t('inscription.lien_confidentialite', 'politique de confidentialité')}</Link>,
  };
  const parts = t('inscription.mention', 'En créant votre compte, vous acceptez les {conditions} et la {confidentialite}.').split(/(\{conditions\}|\{confidentialite\})/);
  return (
    <p className="text-center text-sm leading-relaxed text-subtle" data-testid="terms-notice">
      {parts.map((part, i) => {
        const m = /^\{(\w+)\}$/.exec(part);
        return m && links[m[1]!] ? links[m[1]!] : <Fragment key={i}>{part}</Fragment>;
      })}
    </p>
  );
}

type Step = { kind: 'form' } | { kind: 'verify'; email: string } | { kind: 'google'; data: GoogleProfile };

/**
 * Inscription (page /inscription, ou intégrée dans un parcours avec `suite` : l'utilisateur ne quitte pas la page,
 * le code reçu par e-mail se saisit sur place et le parcours reprend avec sa saisie, ex. demande de financement).
 */
export function RegisterFlow({ suite }: { suite?: string } = {}) {
  const { t: tf } = useDictionary();
  const router = useRouter();
  const sp = useSearchParams();
  const qc = useQueryClient();
  const [step, setStep] = useState<Step>({ kind: 'form' });
  const preset = sp.get('profil');
  const [type, setType] = useState(ACCOUNT_TYPES.some((t) => t.value === preset) ? preset! : 'practitioner');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  // Saisie conservée : « Modifier l’adresse » depuis l’écran du code ramène au formulaire déjà rempli
  const [values, setValues] = useState<Record<string, string>>({});
  const [email, setEmail] = useState('');
  const [hasOrg, setHasOrg] = useState(true);
  const next = safeNext(suite ?? sp.get('suite'), landingFor(type, hasOrg));
  const orgLabel = ACCOUNT_TYPES.find((t) => t.value === type)?.org;

  const done = async (to = next) => {
    // Un autre compte était ouvert : oublié tout de suite, même si la lecture du nouveau échoue
    forgetSession(qc);
    leaveInvitation(to);
    await qc.invalidateQueries({ queryKey: ['me'] });
    router.replace(to);
    router.refresh();
  };
  const run = async (fn: () => Promise<void>) => {
    setPending(true);
    setError(null);
    setInfo(null);
    try {
      await fn();
    } catch (e) {
      setErrors(fieldErrors(e));
      setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  };

  if (step.kind === 'google') return <GoogleComplete data={step.data} onDone={(withOrg, accountType) => done(safeNext(suite ?? sp.get('suite'), landingFor(accountType, withOrg)))} />;

  if (step.kind === 'verify') {
    const verify = (v = code) => run(async () => {
      await clientFetch('/api/auth/verify-email', { body: { email: step.email, code: v } });
      await done();
    });
    return (
      <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); void verify(); }}>
        <p className="text-sm text-subtle">
          {tf('form.compte.derniere_etape_saisissez_le_code_envoye', 'Dernière étape : saisissez le code envoyé à')}{' '}<strong className="text-ink">{step.email}</strong>{tf('form.compte.pensez_a_regarder_dans_les_courriers', '. Pensez à regarder dans les courriers indésirables.')}{' '}
          <button type="button" className="font-semibold text-brand-ink underline" onClick={() => { setError(null); setInfo(null); setStep({ kind: 'form' }); }}>
            {tf('form.compte.modifier_l_adresse', 'Modifier l’adresse')}</button>
        </p>
        {info && <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">{info}</p>}
        <OtpField value={code} onChange={setCode} onComplete={(v) => void verify(v)} />
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <Button type="submit" isPending={pending} isDisabled={code.length < 6} className="h-12 w-full bg-brand font-semibold text-white">{tf('form.compte.confirmer_mon_adresse', 'Confirmer mon adresse')}</Button>
        <button type="button" className="self-start text-sm font-semibold text-brand-ink hover:underline" onClick={() => run(async () => { await clientFetch('/api/auth/resend-verification', { body: { email: step.email } }); setInfo(tf('form.compte.si_un_compte_en_attente_existe_un', 'Si un compte en attente existe, un nouveau code vient d’être envoyé.')); })}>
          {tf('form.compte.renvoyer_le_code', 'Renvoyer le code')}</button>
      </form>
    );
  }

  return (
    <>
      <GoogleButton
        text="signup_with"
        onCredential={(credential) =>
          run(async () => {
            const r = await clientFetch<{ step?: string; token?: string; profile?: GoogleProfile['profile'] }>('/api/auth/google', { body: { credential } });
            if (r.step === 'complete_profile' && r.token && r.profile) setStep({ kind: 'google', data: { token: r.token, profile: r.profile } });
            else await done();
          })
        }
      />
      <Form
        validationErrors={errors}
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          setValues(f);
          setHasOrg(!!f.organizationName?.trim());
          void run(async () => {
            await clientFetch('/api/auth/register', {
              body: {
                email: f.email,
                password: f.password,
                firstName: f.firstName,
                lastName: f.lastName,
                phone: f.phone,
                accountType: type,
                organizationName: f.organizationName?.trim() || undefined,
                city: f.city || undefined,
                referralCode: (sp.get('parrain') ?? f.referralCode) || undefined,
              },
            });
            setCode('');
            setStep({ kind: 'verify', email: f.email!.trim().toLowerCase() });
          });
        }}
      >
        <AccountTypePicker value={type} onChange={setType} />
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <TextField name="firstName" isRequired autoComplete="given-name" defaultValue={values.firstName}>
            <Label>{tf('form.compte.prenom', 'Prénom')}</Label>
            <Input />
            <FieldError />
          </TextField>
          <TextField name="lastName" isRequired autoComplete="family-name" defaultValue={values.lastName}>
            <Label>{tf('form.compte.nom', 'Nom')}</Label>
            <Input />
            <FieldError />
          </TextField>
        </div>
        {orgLabel && <OrganizationField label={orgLabel} optional={orgOptional(type)} defaultValue={values.organizationName} />}
        <EmailField value={email} onChange={setEmail} />
        <TextField name="phone" type="tel" isRequired autoComplete="tel" defaultValue={values.phone}>
          <Label>{tf('form.compte.telephone', 'Téléphone')}</Label>
          <Input inputMode="tel" placeholder={tf('form.compte.ex_06_12_34_56_78', 'Ex. : 06 12 34 56 78')} />
          <FieldError />
        </TextField>
        <PasswordField autoComplete="new-password" minLength={10} defaultValue={values.password} description={tf('form.compte.10_caracteres_minimum_avec_au_moins_une', '10 caractères minimum, avec au moins une lettre et un chiffre.')} />
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <Button type="submit" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">{tf('form.compte.creer_mon_compte', 'Créer mon compte')}</Button>
        <TermsNotice />
      </Form>
      <p className="mt-6 text-center text-sm text-subtle">
        {tf('form.compte.deja_inscrit', 'Déjà inscrit ?')}{' '}
        <Link href={`/connexion${next !== '/espace' ? `?suite=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-brand-ink hover:underline">{tf('form.compte.se_connecter', 'Se connecter')}</Link>
      </p>
    </>
  );
}
