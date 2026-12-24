'use client';

import { useEffect, useRef, useState } from 'react';
import { LoadFailure } from '@/components/load-failure';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import type { LeadConsents } from '@/lib/consents';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useLinkToken } from '@/lib/link-token';
import { readInOrder, readStart } from '@/lib/reading-order';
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
  const [state, setState] = useState<{ view?: View; error?: unknown; missing?: boolean }>({});
  /** Relit, et échoue si la lecture échoue. Une réponse plus ancienne que celle affichée est ignorée (A19, Q1). */
  const reload = async () => {
    const asked = token.current;
    try {
      const view = await readInOrder(() => post<View>('view', { token: asked }));
      if (asked === token.current) setState((s) => (s.view && readStart(s.view) > readStart(view) ? s : { view }));
    } catch (error) {
      if (asked === token.current) setState((s) => (s.view ? s : { error }));
      throw error;
    }
  };
  const load = () => void reload().catch(() => undefined);
  // Un accord a pu être donné ou retiré dans un autre onglet
  const seen = !!state.view;
  const latest = useRef(load);
  useEffect(() => {
    latest.current = load;
  });
  useEffect(() => {
    if (!seen) return;
    const back = () => document.visibilityState !== 'hidden' && latest.current();
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [seen]);
  useLinkToken(SHAPE, (found) => {
    if (!found) return setState((s) => (s.view ? s : { missing: true }));
    token.current = found;
    setState({});
    load();
  });

  if (state.view)
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-subtle">{tf('site.accords.reference', 'Demande {reference}', { reference: state.view.reference })}</p>
        <AccordsDonnes data={state.view} grant={(partnerId, consentVersion) => post('grant', { token: token.current, partnerId, consentVersion })} withdraw={(partnerId) => post('withdraw', { token: token.current, partnerId })} reload={reload} />
      </div>
    );
  if (state.missing) return <p role="alert" className="text-sm text-ink">{tf('site.accords.lien_absent', 'Ouvrez cette page depuis le lien reçu par e-mail. Si vous venez de la recharger, ouvrez de nouveau ce lien.')}</p>;
  if (state.error) return <LoadFailure error={state.error} onRetry={load}>{errorMessage(state.error)}</LoadFailure>;
  return <div aria-busy className="h-40 animate-pulse rounded-xl bg-page" />;
}
