'use client';
import { ct } from '@/lib/content/current';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Description, Input, TextField, toast } from '@heroui/react';
import { enregistre, Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { IdentityWarning } from '@/components/account/identity-warning';
import { PageTitle } from '@/components/account/account-shell';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { sameName } from '@/lib/identity';
import { leaveDeletedAccount, requestLogout, useMe, type Me } from '@/lib/session';
import { useChanges } from '@/lib/use-changes';
import { PasswordField } from '@/components/auth/password-field';

type Session = { id: string; userAgent: string | null; ip: string | null; createdAt: string; lastUsedAt: string; current: boolean };

function device(ua: string | null) {
  if (!ua) return ct('espace.profil.appareil_inconnu', 'Appareil inconnu');
  // rien-en-dur: noms de systèmes et de navigateurs (noms de marques) ; les mots génériques passent par le dictionnaire
  const os = /iPhone|iPad/.test(ua) ? 'iPhone / iPad' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : ct('espace.profil.appareil', 'Appareil');
  // rien-en-dur: noms de navigateurs (noms de marques)
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : ct('espace.profil.navigateur', 'Navigateur');
  return ct('espace.profil.navigateur_sur_appareil', '{navigateur} sur {appareil}', { navigateur: br, appareil: os });
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[var(--radius)] shadow-card bg-card p-5">
      <h2 className="mb-4 text-lg font-bold text-brand-ink">{title}</h2>
      {children}
    </section>
  );
}

export default function Profile() {
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const fiche = useChanges({ firstName: me?.firstName ?? '', lastName: me?.lastName ?? '', phone: me?.phone ?? '' });
  const qc = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  /** Changement de nom en attente de confirmation. */
  const [renaming, setRenaming] = useState<Partial<typeof fiche.values> | null>(null);
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => clientFetch<{ items: Session[] }>('/api/account/sessions') });

  const save = useMutation({
    mutationFn: (b: Partial<typeof fiche.values>) => clientFetch('/api/account/profile', { method: 'PATCH', body: b }),
    onSuccess: (_r, sent) => {
      qc.setQueryData<Me | null>(['me'], (now) => now && { ...now, ...sent });
      fiche.saved(sent);
      setErrors({});
      toast.success(tf('espace.profil.profil_enregistre', 'Profil enregistré'));
      void qc.invalidateQueries({ queryKey: ['me'] });
    },
    onError: (e) => {
      setErrors(fieldErrors(e));
      toast.danger(errorMessage(e));
    },
  });
  const changePw = useMutation({
    mutationFn: (b: Record<string, string>) => clientFetch('/api/account/password', { body: b }),
    onSuccess: () => {
      setPwErrors({});
      toast.success(tf('espace.profil.mot_de_passe_modifie_vos_autres_sessions', 'Mot de passe modifié. Vos autres sessions ont été fermées.'));
      void qc.invalidateQueries({ queryKey: ['sessions'] });
    },
    onError: (e) => {
      setPwErrors(fieldErrors(e));
      toast.danger(errorMessage(e));
    },
  });
  const revoke = useMutation({
    mutationFn: (id: string) => clientFetch(`/api/account/sessions/${id}`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['sessions'] }),
    onError: (e) => toast.danger(errorMessage(e)),
  });
  if (!me) return null;
  return (
    <>
      <PageTitle title={tf('espace.profil.profil_et_securite', 'Profil et sécurité')} />
      {renaming && (
        <IdentityWarning
          title={tf('espace.profil.identite_verifiee_question', 'Changer un nom vérifié ?')}
          onCancel={() => setRenaming(null)}
          onConfirm={() => {
            save.mutate(renaming);
            setRenaming(null);
          }}
        >
          <p>{tf('espace.profil.identite_verifiee_texte', 'L’équipe Wisal a vérifié votre identité sous votre nom actuel. Si vous le changez, votre badge est retiré tout de suite et votre compte repasse en vérification. Vos annonces déjà en ligne y restent, sans badge.')}</p>
        </IdentityWarning>
      )}
      <div className="grid gap-5">
        <Card title={tf('espace.profil.informations', 'Informations')}>
          <Form
            saisie={{ nom: 'profil', pour: null }}
            enregistreA={enregistre(save)}
            validationErrors={errors}
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const change = fiche.changes();
              if (!Object.keys(change).length) return void toast(tf('espace.profil.aucun_changement', 'Aucun changement à enregistrer.'));
              // Nom d'un praticien vérifié : prévenu avant d'enregistrer, la vérification repart (24/12/2026)
              const renamed = !sameName(change.firstName ?? me.firstName, me.firstName) || !sameName(change.lastName ?? me.lastName, me.lastName);
              if (renamed && me.professionalVerification === 'approved') setRenaming(change);
              else save.mutate(change);
            }}
          >
            <TextField name="firstName" value={fiche.values.firstName} onChange={(v) => fiche.set('firstName', v)} isRequired autoComplete="given-name">
              <Label>{tf('espace.profil.prenom', 'Prénom')}</Label>
              <Input />
              <FieldError />
            </TextField>
            <TextField name="lastName" value={fiche.values.lastName} onChange={(v) => fiche.set('lastName', v)} isRequired autoComplete="family-name">
              <Label>{tf('espace.profil.nom', 'Nom')}</Label>
              <Input />
              <FieldError />
            </TextField>
            <TextField name="phone" type="tel" value={fiche.values.phone} onChange={(v) => fiche.set('phone', v)} isRequired autoComplete="tel">
              <Label>{tf('espace.profil.telephone', 'Téléphone')}</Label>
              <Input />
              <FieldError />
            </TextField>
            <TextField value={me.email} isReadOnly>
              <Label>{tf('espace.profil.email', 'Email')}</Label>
              <Input />
              <Description>{tf('espace.profil.pour_changer_d_email_ecrivez_a_l_equipe', 'Pour changer d’email, écrivez à l’équipe Wisal.')}</Description>
            </TextField>
            <div className="sm:col-span-2">
              <Button type="submit" isPending={save.isPending} className="bg-brand font-semibold text-white">{tf('espace.profil.enregistrer', 'Enregistrer')}</Button>
            </div>
          </Form>
        </Card>

        <Card title={tf('espace.profil.mot_de_passe', 'Mot de passe')}>
          <Form
            validationErrors={pwErrors}
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              changePw.mutate(Object.fromEntries(new FormData(form)) as Record<string, string>, { onSuccess: () => form.reset() });
            }}
          >
            <PasswordField name="currentPassword" label={tf('espace.profil.mot_de_passe_actuel', 'Mot de passe actuel')} autoComplete="current-password" />
            <PasswordField name="newPassword" label={tf('espace.profil.nouveau_mot_de_passe', 'Nouveau mot de passe')} autoComplete="new-password" minLength={10} description={tf('espace.profil.10_caracteres_minimum_avec_une_lettre_et', '10 caractères minimum, avec une lettre et un chiffre.')} />
            <div className="sm:col-span-2">
              <Button type="submit" isPending={changePw.isPending} variant="outline">{tf('espace.profil.changer_le_mot_de_passe', 'Changer le mot de passe')}</Button>
            </div>
          </Form>
        </Card>

        <Card title={tf('espace.profil.appareils_connectes', 'Appareils connectés')}>
          {sessions.isPending ? (
            <div className="h-24 animate-pulse rounded-xl bg-page" />
          ) : (
            <ul className="divide-y divide-line">
              {sessions.data?.items.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-ink">
                      {device(s.userAgent)} {s.current && <span className="ml-1 rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">{tf('espace.profil.cet_appareil', 'Cet appareil')}</span>}
                    </p>
                    <p className="text-xs text-subtle">{tf('espace.profil.derniere_activite', 'Dernière activité :') + ' '}{formatDate(s.lastUsedAt)}</p>
                  </div>
                  {!s.current && (
                    <Button size="sm" variant="ghost" isPending={revoke.isPending && revoke.variables === s.id} onPress={() => revoke.mutate(s.id)}>
                      {tf('espace.profil.deconnecter', 'Déconnecter')}</Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" onPress={() => void requestLogout()}>{tf('espace.profil.se_deconnecter', 'Se déconnecter')}</Button>
            <Button variant="ghost" onPress={() => void requestLogout(true)}>{tf('espace.profil.se_deconnecter_de_tous_les_appareils', 'Se déconnecter de tous les appareils')}</Button>
          </div>
        </Card>

        <Card title={tf('espace.profil.mes_donnees', 'Mes données')}>
          <p className="text-sm text-subtle">{tf('espace.profil.telechargez_une_copie_de_toutes_vos', 'Téléchargez une copie de toutes vos données (loi 09-08). La suppression du compte est immédiate : vos données personnelles sont effacées et vos annonces archivées.')}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`${process.env.NEXT_PUBLIC_API_URL}/api/account/export`} className="inline-flex h-10 items-center rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page">
              {tf('espace.profil.telecharger_mes_donnees', 'Télécharger mes données')}</a>
            <DeleteAccount onDeleted={leaveDeletedAccount} />
          </div>
        </Card>
      </div>
    </>
  );
}

function DeleteAccount({ onDeleted }: { onDeleted: () => void }) {
  const { t: tf } = useDictionary();
  const [open, setOpen] = useState(false);
  const del = useMutation({
    mutationFn: (password: string) => clientFetch('/api/account', { method: 'DELETE', body: { password, confirm: tf('espace.profil.supprimer', 'SUPPRIMER') } }),
    onSuccess: () => {
      toast.success(tf('espace.profil.votre_compte_a_ete_supprime', 'Votre compte a été supprimé.'));
      onDeleted();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  if (!open)
    return (
      <Button variant="danger-soft" onPress={() => setOpen(true)}>
        {tf('espace.profil.supprimer_mon_compte', 'Supprimer mon compte')}</Button>
    );
  return (
    <Form
      className="flex w-full flex-col gap-3 rounded-xl border border-danger/30 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        del.mutate(String(new FormData(e.currentTarget).get('password')));
      }}
    >
      <p className="text-sm text-ink">{tf('espace.profil.cette_action_ferme_toutes_vos_sessions', 'Cette action ferme toutes vos sessions et supprime vos données personnelles. Confirmez avec votre mot de passe.')}</p>
      <TextField name="password" type="password" isRequired autoComplete="current-password">
        <Label>{tf('espace.profil.mot_de_passe', 'Mot de passe')}</Label>
        <Input />
      </TextField>
      <div className="flex gap-2">
        <Button variant="secondary" onPress={() => setOpen(false)}>{tf('espace.profil.annuler', 'Annuler')}</Button>
        <Button type="submit" variant="danger" isPending={del.isPending}>{tf('espace.profil.supprimer_definitivement', 'Supprimer définitivement')}</Button>
      </div>
    </Form>
  );
}
