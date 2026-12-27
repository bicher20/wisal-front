'use client';

import { Button } from '@heroui/react';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { CaseAccord } from '@/components/consents/case-accord';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { mustReread } from '@/lib/consents';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';
import type { MyAccessRequest } from '@/lib/transfer/types';

/**
 * Accord facultatif du repreneur pour que LE cédant de l'annonce lise son nom et son message (27/12/2026). Sans lui, la demande
 * reste anonyme pour le cédant. Texte et empreinte viennent de l'API ; route absente (API antérieure) : aucune case.
 */
export function usePartageCedant(enabled = true) {
  const q = useQuery({ queryKey: ['transfer-share-consent'], enabled, staleTime: Infinity, gcTime: 0, retry: false, refetchOnReconnect: false, queryFn: () => clientFetch<{ version: string; text: string }>('/api/transfer/share-consent') });
  /** Empreinte lue au moment de cocher : un texte changé depuis décoche la case de lui-même. */
  const [seen, setSeen] = useState<string | null>(null);
  const offer = q.data;
  const ticked = !!offer && seen === offer.version;
  return { offer, ticked, tick: (v: boolean) => setSeen(v && offer ? offer.version : null), version: ticked ? offer.version : undefined, reread: () => { setSeen(null); void q.refetch(); } };
}
type Partage = ReturnType<typeof usePartageCedant>;

/** Case de la demande : décochée, et ce qui se passe si elle le reste. */
export function CasePartage({ partage }: { partage: Partage }) {
  const { t: tf } = useDictionary();
  if (!partage.offer) return null;
  return (
    <div className="flex flex-col gap-2 border-t border-line pt-4">
      <p className="text-sm font-semibold text-ink">{tf('site.cession.partage_titre', 'Vous présenter au cédant (facultatif)')}</p>
      <CaseAccord checked={partage.ticked} onChange={partage.tick}>{partage.offer.text}</CaseAccord>
      <p className="text-sm text-subtle">{tf('site.cession.partage_aide', 'Sans cet accord, le cédant ne voit ni votre nom ni votre message. L’équipe Wisal étudie quand même votre demande.')}</p>
    </div>
  );
}

/** Demande déjà faite : l'accord donné, à retirer, ou à donner. `shareConsentAt` absent : API antérieure, rien à montrer. */
export function PartageDemande({ request: r }: { request: MyAccessRequest }) {
  const { t: tf } = useDictionary();
  const qc = useQueryClient();
  const known = r.shareConsentAt !== undefined && r.status !== 'declined';
  const partage = usePartageCedant(known && !r.shareConsentAt);
  const reload = () => qc.invalidateQueries({ queryKey: ['my-transfer-requests'] });
  const give = useMutation({
    mutationFn: (consentVersion: string) => clientFetch(`/api/transfer/my-requests/${r.id}/share`, { body: { consentVersion } }),
    onSuccess: reload,
    onError: (e) => mustReread(e) && partage.reread(),
  });
  if (!known) return null;
  if (r.shareConsentAt)
    return (
      <div className="flex w-full flex-col items-start gap-1 border-t border-line pt-3">
        <p className="flex items-start gap-1.5 text-sm text-ok"><CheckCircle size={18} weight="fill" className="mt-px shrink-0" aria-hidden /> {tf('site.cession.partage_donne', 'Le cédant peut lire votre nom et votre message depuis le {date}.', { date: formatDate(r.shareConsentAt) })}</p>
        <ConfirmButton
          label={tf('espace.accords.retirer', 'Retirer mon accord')}
          name={tf('site.cession.partage_retirer', 'Retirer mon accord pour ce cédant')}
          title={tf('espace.accords.retirer_question', 'Retirer votre accord ?')}
          text={tf('site.cession.partage_retirer_texte', 'Le cédant ne verra plus votre nom ni votre message. Ce qu’il a déjà lu ne peut pas être repris.')}
          onConfirm={async () => {
            await clientFetch(`/api/transfer/my-requests/${r.id}/share`, { method: 'DELETE' });
            await reload();
          }}
        />
      </div>
    );
  if (!partage.offer) return null;
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <CasePartage partage={partage} />
      {give.error && <p role="alert" className="text-sm text-danger">{errorMessage(give.error)}</p>}
      <Button size="sm" variant="outline" isDisabled={!partage.version} isPending={give.isPending} onPress={() => partage.version && give.mutate(partage.version)} className="min-h-11">{tf('espace.accords.donner', 'Donner mon accord')}</Button>
    </div>
  );
}
