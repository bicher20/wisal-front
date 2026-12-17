'use client';

import { Button, Description, FieldError, Form, Input, Label, TextField, toast } from '@heroui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { PageTitle } from '@/components/account/account-shell';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { useMe } from '@/lib/session';

type Session = { id: string; userAgent: string | null; ip: string | null; createdAt: string; lastUsedAt: string; current: boolean };

function device(ua: string | null) {
  if (!ua) return 'Appareil inconnu';
  const os = /iPhone|iPad/.test(ua) ? 'iPhone / iPad' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Appareil';
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Navigateur';
  return `${br} sur ${os}`;
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[var(--radius)] border border-line bg-card p-5">
      <h2 className="mb-4 text-lg font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export default function Profile() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => clientFetch<{ items: Session[] }>('/api/account/sessions') });

  const save = useMutation({
    mutationFn: (b: Record<string, string>) => clientFetch('/api/account/profile', { method: 'PATCH', body: b }),
    onSuccess: () => {
      setErrors({});
      toast.success('Profil enregistré');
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
      toast.success('Mot de passe modifié. Vos autres sessions ont été fermées.');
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
  const logout = async (all: boolean) => {
    await clientFetch(all ? '/api/auth/logout-all' : '/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    // Rechargement complet : vide tous les caches en mémoire et évite la redirection de garde vers la connexion
    window.location.assign('/');
  };

  if (!me) return null;
  return (
    <>
      <PageTitle title="Profil et sécurité" />
      <div className="grid gap-5">
        <Card title="Informations">
          <Form
            validationErrors={errors}
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>);
            }}
          >
            <TextField name="firstName" defaultValue={me.firstName} isRequired autoComplete="given-name">
              <Label>Prénom</Label>
              <Input />
              <FieldError />
            </TextField>
            <TextField name="lastName" defaultValue={me.lastName} isRequired autoComplete="family-name">
              <Label>Nom</Label>
              <Input />
              <FieldError />
            </TextField>
            <TextField name="phone" type="tel" defaultValue={me.phone ?? ''} isRequired autoComplete="tel">
              <Label>Téléphone</Label>
              <Input />
              <FieldError />
            </TextField>
            <TextField value={me.email} isReadOnly>
              <Label>Email</Label>
              <Input />
              <Description>Pour changer d’email, écrivez à l’équipe Wisal.</Description>
            </TextField>
            <div className="sm:col-span-2">
              <Button type="submit" isPending={save.isPending} className="bg-brand font-semibold text-white">Enregistrer</Button>
            </div>
          </Form>
        </Card>

        <Card title="Mot de passe">
          <Form
            validationErrors={pwErrors}
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              changePw.mutate(Object.fromEntries(new FormData(form)) as Record<string, string>, { onSuccess: () => form.reset() });
            }}
          >
            <TextField name="currentPassword" type="password" isRequired autoComplete="current-password">
              <Label>Mot de passe actuel</Label>
              <Input />
              <FieldError />
            </TextField>
            <TextField name="newPassword" type="password" isRequired minLength={10} autoComplete="new-password">
              <Label>Nouveau mot de passe</Label>
              <Input />
              <Description>10 caractères minimum, avec une lettre et un chiffre.</Description>
              <FieldError />
            </TextField>
            <div className="sm:col-span-2">
              <Button type="submit" isPending={changePw.isPending} variant="outline">Changer le mot de passe</Button>
            </div>
          </Form>
        </Card>

        <Card title="Appareils connectés">
          {sessions.isPending ? (
            <div className="h-24 animate-pulse rounded-xl bg-page" />
          ) : (
            <ul className="divide-y divide-line">
              {sessions.data?.items.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-ink">
                      {device(s.userAgent)} {s.current && <span className="ml-1 rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">Cet appareil</span>}
                    </p>
                    <p className="text-xs text-subtle">Dernière activité : {formatDate(s.lastUsedAt)}</p>
                  </div>
                  {!s.current && (
                    <Button size="sm" variant="ghost" isPending={revoke.isPending && revoke.variables === s.id} onPress={() => revoke.mutate(s.id)}>
                      Déconnecter
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" onPress={() => void logout(false)}>Se déconnecter</Button>
            <Button variant="ghost" onPress={() => void logout(true)}>Se déconnecter de tous les appareils</Button>
          </div>
        </Card>

        <Card title="Mes données">
          <p className="text-sm text-subtle">Téléchargez une copie de toutes vos données (loi 09-08). La suppression du compte est immédiate : vos données personnelles sont effacées et vos annonces archivées.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`${process.env.NEXT_PUBLIC_API_URL}/api/account/export`} className="inline-flex h-10 items-center rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page">
              Télécharger mes données
            </a>
            <DeleteAccount onDeleted={() => void logout(false)} />
          </div>
        </Card>
      </div>
    </>
  );
}

function DeleteAccount({ onDeleted }: { onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const del = useMutation({
    mutationFn: (password: string) => clientFetch('/api/account', { method: 'DELETE', body: { password, confirm: 'SUPPRIMER' } }),
    onSuccess: () => {
      toast.success('Votre compte a été supprimé.');
      onDeleted();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  if (!open)
    return (
      <Button variant="danger-soft" onPress={() => setOpen(true)}>
        Supprimer mon compte
      </Button>
    );
  return (
    <Form
      className="flex w-full flex-col gap-3 rounded-xl border border-danger/30 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        del.mutate(String(new FormData(e.currentTarget).get('password')));
      }}
    >
      <p className="text-sm text-ink">Cette action ferme toutes vos sessions et supprime vos données personnelles. Confirmez avec votre mot de passe.</p>
      <TextField name="password" type="password" isRequired autoComplete="current-password">
        <Label>Mot de passe</Label>
        <Input />
      </TextField>
      <div className="flex gap-2">
        <Button variant="secondary" onPress={() => setOpen(false)}>Annuler</Button>
        <Button type="submit" variant="danger" isPending={del.isPending}>Supprimer définitivement</Button>
      </div>
    </Form>
  );
}
