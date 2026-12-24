'use client';

import { useRef, useState } from 'react';
import { LoadFailure } from '@/components/load-failure';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import type { LeadConsents } from '@/lib/consents';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useLinkToken } from '@/lib/link-token';
import { AccordsDonnes } from './accords-donnes';

type View = LeadConsents & { reference: string };
const SHAPE = /^[\w-]{8,500}\.[\w-]{8,200}$/;
const post = <T,>(action: string, body: object) => clientFetch<T>(`/api/consents/link/${action}`, { body });

/**
 * Accords d'une demande envoyée sans compte, par le lien reçu par e-mail. Le jeton ne quitte pas la mémoire de cette page :
 * ni adresse, ni stockage, ni clé de cache. Page rechargée : la personne rouvre le lien de l'e-mail.
 */
export function LienAccords() {
  const { t: tf } = useDictionary();
  const token = useRef('');
  const [state, setState] = useState<{ view?: View; readAt?: number; error?: unknown; missing?: boolean }>({});
  /** Numéro de la dernière lecture réussie. */
  const reads = useRef(0);
  const load = async () => {
    try {
      const view = await post<View>('view', { token: token.current });
      setState({ view, readAt: ++reads.current });
    } catch (error) {
      setState((s) => ({ ...s, error }));
    }
  };
  useLinkToken(SHAPE, (found) => {
    if (!found) return setState((s) => (s.view ? s : { missing: true }));
    token.current = found;
    setState({});
    void load();
  });

  if (state.view)
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-subtle">{tf('site.accords.reference', 'Demande {reference}', { reference: state.view.reference })}</p>
        <AccordsDonnes data={state.view} readAt={state.readAt ?? 0} grant={(partnerId, consentVersion) => post('grant', { token: token.current, partnerId, consentVersion })} withdraw={(partnerId) => post('withdraw', { token: token.current, partnerId })} reload={load} />
      </div>
    );
  if (state.missing) return <p role="alert" className="text-sm text-ink">{tf('site.accords.lien_absent', 'Ouvrez cette page depuis le lien reçu par e-mail. Si vous venez de la recharger, ouvrez de nouveau ce lien.')}</p>;
  if (state.error) return <LoadFailure error={state.error} onRetry={() => void load()}>{errorMessage(state.error)}</LoadFailure>;
  return <div aria-busy className="h-40 animate-pulse rounded-xl bg-page" />;
}
