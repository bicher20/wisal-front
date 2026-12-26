'use client';

import { Button } from '@heroui/react';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { LoadFailure } from '@/components/load-failure';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';
import { forgetInvitation, INVITATION_PAGE, INVITATION_TOKEN, keepInvitation, pendingInvitation } from '@/lib/invitation';
import { useLinkToken } from '@/lib/link-token';
import { Unavailable } from '@/components/unavailable';
import { loginHref, requestLogout, useMe } from '@/lib/session';
import { ORG_ROLES } from '@/lib/team';

type View = { organization: string; role: string; expiresAt: string };

/** Invitation à rejoindre une structure : lue sans connexion, acceptée par un clic avec le compte de l'adresse invitée. */
export function InvitationFlow() {
  const { t: tf, record } = useDictionary();
  const { data: me, isPending, refetch, unreadable } = useMe();
  const qc = useQueryClient();
  const [state, setState] = useState<{ view?: View; error?: unknown; missing?: boolean; refused?: boolean }>({});

  /** Invitation finie : le jeton ne sert plus à rien. */
  const failed = (error: unknown) => {
    if (error instanceof ApiError && error.code === 'INVITATION_INVALID') {
      forgetInvitation();
      setState({ error });
    }
  };
  const load = async () => {
    setState({});
    const token = pendingInvitation();
    if (!token) return setState({ missing: true });
    try {
      setState({ view: await clientFetch<View>('/api/invitations/view', { body: { token } }) });
    } catch (error) {
      setState({ error });
      failed(error);
    }
  };
  useLinkToken(INVITATION_TOKEN, (found) => {
    // Lien tronqué : ne pas montrer à sa place une invitation plus ancienne
    if (found === '') forgetInvitation();
    else if (found) keepInvitation(found);
    void load();
  });
  const accept = useMutation({
    mutationFn: () => clientFetch<{ organizationId: string }>('/api/invitations/accept', { body: { token: pendingInvitation() } }),
    onSuccess: async () => {
      forgetInvitation();
      await qc.invalidateQueries({ queryKey: ['me'] });
    },
    onError: failed,
  });

  if (state.missing) return <p role="alert" className="text-sm text-ink">{tf('site.invitation.lien_absent', 'Ouvrez cette page depuis le lien reçu par e-mail.')}</p>;
  if (state.refused) return <p role="status" className="text-sm text-ink">{tf('site.invitation.refusee', 'Vous n’avez pas rejoint cette structure. Le lien reçu par e-mail reste utilisable jusqu’à sa date de fin si vous changez d’avis.')}</p>;
  if (state.error) return <LoadFailure error={state.error} onRetry={() => void load()}>{errorMessage(state.error)}</LoadFailure>;
  if (!state.view || isPending) return <div aria-busy className="h-40 animate-pulse rounded-xl bg-page" />;
  const v = state.view;

  if (accept.isSuccess)
    return (
      <div role="status" className="flex flex-col items-start gap-3">
        <CheckCircle size={36} weight="fill" className="text-ok" aria-hidden />
        <p className="font-semibold text-ink">{tf('site.invitation.acceptee', 'Vous faites maintenant partie de « {structure} ».', { structure: v.organization })}</p>
        <Link href="/espace" className="inline-flex h-11 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover">{tf('site.invitation.ouvrir_mon_espace', 'Ouvrir mon espace')}</Link>
      </div>
    );

  if (unreadable) return <Unavailable onRetry={() => void refetch()} />;
  const otherAddress = accept.error instanceof ApiError && accept.error.code === 'INVITATION_OTHER_ADDRESS';
  return (
    <div className="flex flex-col gap-4">
      <p className="text-ink">{tf('site.invitation.texte', '« {structure} » vous invite à rejoindre sa structure sur Wisal.', { structure: v.organization })}</p>
      <p className="text-sm text-subtle">
        {tf('site.invitation.role_et_date', 'Votre rôle : {role}. Invitation valable jusqu’au {date}.', { role: (record('option.roles_structure', ORG_ROLES)[v.role] ?? v.role).toLowerCase(), date: formatDate(v.expiresAt) })}
      </p>
      {me ? (
        <>
          <p className="text-sm text-subtle">{tf('site.invitation.compte', 'Vous êtes connecté avec {email}.', { email: me.email })}</p>
          {accept.error && <p role="alert" className="text-sm text-danger">{errorMessage(accept.error)}</p>}
          {otherAddress ? (
            <>
              <p className="text-sm text-subtle">{tf('site.invitation.changer_de_compte', 'Déconnectez-vous, puis ouvrez de nouveau le lien reçu par e-mail.')}</p>
              <Button variant="outline" className="h-11 self-start" onPress={() => void requestLogout()}>{tf('site.commun.se_deconnecter', 'Se déconnecter')}</Button>
            </>
          ) : (
            <Button isPending={accept.isPending} onPress={() => accept.mutate()} className="h-12 w-full bg-brand font-semibold text-white">{tf('site.invitation.accepter', 'Rejoindre la structure')}</Button>
          )}
        </>
      ) : (
        <>
          <p className="text-sm text-subtle">{tf('site.invitation.meme_adresse', 'Connectez-vous ou créez votre compte avec l’adresse e-mail qui a reçu l’invitation. Vous reviendrez ici pour l’accepter.')}</p>
          <Link href={loginHref(INVITATION_PAGE)} className="flex h-12 items-center justify-center rounded-full bg-brand font-semibold text-white hover:bg-brand-hover">{tf('site.commun.se_connecter', 'Se connecter')}</Link>
          <Link href={`/inscription?suite=${encodeURIComponent(INVITATION_PAGE)}`} className="flex h-12 items-center justify-center rounded-xl border border-line font-semibold text-ink hover:bg-page">{tf('site.invitation.creer_un_compte', 'Créer un compte')}</Link>
        </>
      )}
      <button
        type="button"
        className="min-h-11 self-start text-sm font-semibold text-subtle hover:text-ink hover:underline"
        onClick={() => {
          forgetInvitation();
          setState({ refused: true });
        }}
      >
        {tf('site.invitation.ne_pas_rejoindre', 'Ne pas rejoindre')}
      </button>
    </div>
  );
}
