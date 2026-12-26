'use client';

import { Button, Input, TextField, toast } from '@heroui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { StructureIdentity } from '@/components/account/structure-identity';
import { FieldSelect } from '@/components/academy/field-select';
import { FieldError } from '@/components/forms/field-error';
import { Form } from '@/components/forms/form';
import { LoadFailure } from '@/components/load-failure';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { Label } from '@/components/ui/field-label';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';
import { useOrgNames } from '@/lib/org-names';
import { useMe, type Me } from '@/lib/session';
import { canInvite, canRemove, ORG_ROLES, type TeamInvitation, type TeamMember } from '@/lib/team';

type Org = NonNullable<Me['organizations']>[number];
const CARD = 'rounded-[var(--radius)] bg-card p-5 shadow-card';

/** « Équipe » : les personnes de la structure, leurs rôles et les invitations en attente. */
export function TeamPage() {
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const [chosen, setChosen] = useState<string | null>(null);
  const orgs = me?.organizations ?? [];
  const org = orgs.find((o) => o.id === chosen) ?? orgs[0];
  const nameOf = useOrgNames(orgs);
  return (
    <>
      <PageTitle title={tf('espace.equipe.titre', 'Équipe')} subtitle={tf('espace.equipe.sous_titre', 'Les personnes qui travaillent avec vous dans votre structure.')} />
      {!org ? (
        <EmptyState title={tf('espace.equipe.aucune_structure', 'Aucune structure')} text={tf('espace.equipe.aucune_structure_texte', 'Votre compte n’est rattaché à aucune structure. Pour en rejoindre une, demandez une invitation à son responsable.')} />
      ) : (
        <>
          {orgs.length > 1 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {orgs.map((o) => (
                <button key={o.id} type="button" aria-pressed={o.id === org.id} onClick={() => setChosen(o.id)} className={`min-h-11 rounded-full border px-4 text-sm font-medium ${o.id === org.id ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-card text-subtle'}`}>
                  {nameOf(o.id)}
                </button>
              ))}
            </div>
          )}
          <Team key={org.id} org={org} me={me!} />
        </>
      )}
    </>
  );
}

function Team({ org, me: account }: { org: Org; me: Me }) {
  const me = account.id;
  const { t: tf, record } = useDictionary();
  const roles = record('option.roles_structure', ORG_ROLES);
  const qc = useQueryClient();
  const manages = org.role === 'owner' || org.role === 'admin';
  const base = `/api/account/organizations/${org.id}`;
  const members = useQuery({ queryKey: ['team-members', org.id], queryFn: () => clientFetch<{ items: TeamMember[] }>(`${base}/members`) });
  const invitations = useQuery({ queryKey: ['team-invitations', org.id], enabled: manages, queryFn: () => clientFetch<{ items: TeamInvitation[] }>(`${base}/invitations`) });
  // Recruteurs : seuls les cabinets et laboratoires recrutent sur Wisal
  const recruits = manages && ['cabinet', 'lab'].includes(org.type);
  const recruiters = useQuery({ queryKey: ['team-recruiters', org.id], enabled: recruits, queryFn: () => clientFetch<{ items: { userId: string }[] }>(`/api/career/organizations/${org.id}/recruiters`) });
  const refresh = () => Promise.all(['team-members', 'team-invitations', 'team-recruiters'].map((k) => qc.invalidateQueries({ queryKey: [k, org.id] })));

  const recruiter = useMutation({
    mutationFn: ({ userId, on }: { userId: string; on: boolean }) => (on ? clientFetch(`/api/career/organizations/${org.id}/recruiters`, { body: { userId } }) : clientFetch(`/api/career/organizations/${org.id}/recruiters/${userId}`, { method: 'DELETE' })),
    onSettled: () => qc.invalidateQueries({ queryKey: ['team-recruiters', org.id] }),
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const resend = useMutation({
    mutationFn: (id: string) => clientFetch<{ message?: string }>(`${base}/invitations/${id}/resend`, { method: 'POST' }),
    onSuccess: (r) => {
      toast.success(r.message ?? tf('espace.equipe.invitation_enregistree', 'Invitation enregistrée.'));
      void refresh();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });

  return (
    <div className="flex flex-col gap-6">
      <section className={CARD} aria-labelledby="membres">
        <h2 id="membres" className="mb-3 text-lg font-bold text-brand-ink">{org.name}</h2>
        {members.isPending ? (
          <div className="h-24 animate-pulse rounded-xl bg-page" aria-busy />
        ) : !members.data ? (
          <LoadFailure error={members.error} onRetry={() => void members.refetch()}>{errorMessage(members.error)}</LoadFailure>
        ) : (
          <ul className="divide-y divide-line">
            {members.data.items.map((m) => {
              const name = `${m.firstName} ${m.lastName}`.trim() || m.email;
              const isRecruiter = !!recruiters.data?.items.some((r) => r.userId === m.userId);
              return (
                <li key={m.userId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">
                      {name} {m.userId === me && <span className="text-sm font-normal text-subtle">{tf('espace.equipe.vous', '(vous)')}</span>}
                    </p>
                    <p className="break-words text-sm text-subtle">{m.email}</p>
                    <p className="text-sm text-subtle">{roles[m.role] ?? m.role}{isRecruiter && m.role === 'member' ? tf('espace.equipe.et_recruteur', ' · recruteur') : ''}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {/* Propriétaire et administrateurs traitent déjà les candidatures */}
                    {recruiters.data && m.role === 'member' && (
                      <Button size="sm" variant="ghost" className="min-h-11" isPending={recruiter.isPending && recruiter.variables.userId === m.userId} onPress={() => recruiter.mutate({ userId: m.userId, on: !isRecruiter })} aria-label={isRecruiter ? tf('espace.equipe.retirer_recruteur_nom', 'Retirer le rôle de recruteur à {nom}', { nom: name }) : tf('espace.equipe.nommer_recruteur_nom', 'Nommer {nom} recruteur', { nom: name })}>
                        {isRecruiter ? tf('espace.equipe.retirer_recruteur', 'Retirer le rôle de recruteur') : tf('espace.equipe.nommer_recruteur', 'Nommer recruteur')}
                      </Button>
                    )}
                    {m.userId !== me && canRemove(org.role, m.role) && (
                      <ConfirmButton
                        label={tf('espace.equipe.retirer', 'Retirer')}
                        name={tf('espace.equipe.retirer_nom', 'Retirer {nom}', { nom: name })}
                        title={tf('espace.equipe.retirer_question', 'Retirer cette personne ?')}
                        text={tf('espace.equipe.retirer_texte', '{nom} n’aura plus accès à « {structure} ». Les annonces publiées au nom de la structure y restent.', { nom: name, structure: org.name })}
                        onConfirm={async () => {
                          await clientFetch(`${base}/members/${m.userId}`, { method: 'DELETE' });
                          await refresh();
                        }}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {recruiters.data && <p className="mt-3 text-sm text-subtle">{tf('espace.equipe.recruteur_aide', 'Un recruteur lit les candidatures reçues et les CV de la structure.')}</p>}
      </section>

      {manages && <Invite org={org} base={base} onSent={refresh} />}

      {/* API sans cette route (404) : rien à montrer */}
      {manages && !(invitations.error instanceof ApiError && invitations.error.status === 404) && (
        <section className={CARD} aria-labelledby="invitations">
          <h2 id="invitations" className="mb-3 text-lg font-bold text-brand-ink">{tf('espace.equipe.invitations', 'Invitations en attente')}</h2>
          {invitations.isPending ? (
            <div className="h-16 animate-pulse rounded-xl bg-page" aria-busy />
          ) : !invitations.data ? (
            <LoadFailure error={invitations.error} onRetry={() => void invitations.refetch()}>{errorMessage(invitations.error)}</LoadFailure>
          ) : !invitations.data.items.length ? (
            <p className="text-sm text-subtle">{tf('espace.equipe.aucune_invitation', 'Aucune invitation en attente.')}</p>
          ) : (
            <ul className="divide-y divide-line">
              {invitations.data.items.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="break-words font-medium text-ink">{i.email}</p>
                    <p className="text-sm text-subtle">
                      {roles[i.role] ?? i.role} · {i.expired ? tf('espace.equipe.expiree', 'expirée le {date}', { date: formatDate(i.expiresAt) }) : tf('espace.equipe.valable', 'valable jusqu’au {date}', { date: formatDate(i.expiresAt) })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {canInvite(org.role, i.role) && (
                      <Button size="sm" variant="ghost" className="min-h-11" isPending={resend.isPending && resend.variables === i.id} onPress={() => resend.mutate(i.id)} aria-label={tf('espace.equipe.renvoyer_a', 'Renvoyer l’invitation à {email}', { email: i.email })}>
                        {tf('espace.equipe.renvoyer', 'Renvoyer')}
                      </Button>
                    )}
                    <ConfirmButton
                      label={tf('espace.equipe.annuler_invitation', 'Annuler l’invitation')}
                      name={tf('espace.equipe.annuler_invitation_a', 'Annuler l’invitation à {email}', { email: i.email })}
                      title={tf('espace.equipe.annuler_question', 'Annuler cette invitation ?')}
                      text={tf('espace.equipe.annuler_texte', 'Le lien reçu par {email} ne fonctionnera plus.', { email: i.email })}
                      onConfirm={async () => {
                        await clientFetch(`${base}/invitations/${i.id}`, { method: 'DELETE' });
                        await refresh();
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {manages && <StructureIdentity org={org} me={account} />}
    </div>
  );
}

/** Invitation par e-mail. Le message de l'API est montré tel quel : jamais « membre ajouté », jamais si l'adresse a un compte. */
function Invite({ org, base, onSent }: { org: Org; base: string; onSent: () => Promise<unknown> }) {
  const { t: tf, record } = useDictionary();
  const roles = record('option.roles_structure', ORG_ROLES);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<string>('member');
  const invite = useMutation({
    mutationFn: () => clientFetch<{ message?: string }>(`${base}/members`, { body: { email: email.trim(), role } }),
    onSuccess: () => {
      setEmail('');
      // Un rôle étendu se choisit à chaque fois
      setRole('member');
      void onSent();
    },
  });
  const errors = useMemo(() => fieldErrors(invite.error), [invite.error]);
  return (
    <section className={CARD} aria-labelledby="inviter">
      <h2 id="inviter" className="text-lg font-bold text-brand-ink">{tf('espace.equipe.inviter', 'Inviter une personne')}</h2>
      <p className="mb-4 mt-1 text-sm text-subtle">{tf('espace.equipe.inviter_aide', 'Elle reçoit un e-mail et rejoint la structure seulement si elle accepte.')}</p>
      <Form
        saisie={{ nom: 'invitation', pour: org.id }}
        validationErrors={errors}
        className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!invite.isPending) invite.mutate();
        }}
      >
        <TextField name="email" type="email" value={email} onChange={setEmail} isRequired maxLength={200} autoComplete="off">
          <Label>{tf('espace.equipe.email', 'Adresse e-mail')}</Label>
          <Input />
          <FieldError />
        </TextField>
        {canInvite(org.role, 'admin') && <FieldSelect name="role" label={tf('espace.equipe.role', 'Rôle')} value={role} onChange={setRole} options={[['member', roles.member!], ['admin', roles.admin!]]} />}
        <div className="flex flex-col gap-3 sm:col-span-2">
          {invite.error && <p role="alert" className="text-sm text-danger">{errorMessage(invite.error)}</p>}
          {invite.isSuccess && <p role="status" className="rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">{invite.data.message ?? tf('espace.equipe.invitation_enregistree', 'Invitation enregistrée.')}</p>}
          <Button type="submit" isPending={invite.isPending} className="h-11 self-start bg-brand font-semibold text-white">{tf('espace.equipe.envoyer', 'Envoyer l’invitation')}</Button>
        </div>
      </Form>
    </section>
  );
}
