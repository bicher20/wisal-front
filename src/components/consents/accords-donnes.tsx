'use client';

import { Button } from '@heroui/react';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { mustReread, type LeadConsents, type Offer } from '@/lib/consents';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';
import { CaseAccord } from './case-accord';

/** Ce que l'on sait d'un accord depuis le geste de la personne, tant que les données n'ont pas été relues. */
type Outcome = { kind: 'given' | 'withdrawn' | 'unknown'; at: string; readAt: number };
/** Réponse perdue ou panne : l'API a pu enregistrer le geste. Un refus net (4xx), lui, n'a rien changé. */
const maybeDone = (e: unknown) => !(e instanceof ApiError) || e.status >= 500 || e.status === 408 || e.status === 0;

/**
 * Gestes sur des accords (A19, N1) : l'écran dit tout de suite ce qui vient d'être fait, ou que l'état est inconnu, jamais
 * l'ancien état. Oublié dès que les données sont relues (`readAt` : date ou numéro de la dernière lecture réussie).
 */
export function useGestes(readAt: number, reload: () => Promise<unknown>) {
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  /** Dernière ligne touchée : son état reçoit le focus et est annoncé (N6). */
  const [last, setLast] = useState<{ ids: string[] } | null>(null);
  return {
    outcome: (id: string): Outcome | undefined => (outcomes[id]?.readAt === readAt ? outcomes[id] : undefined),
    last,
    run: async (ids: string[], kind: 'given' | 'withdrawn', action: () => Promise<unknown>) => {
      const mark = (k: Outcome['kind']) => setOutcomes((o) => ({ ...o, ...Object.fromEntries(ids.map((id) => [id, { kind: k, at: new Date().toISOString(), readAt }])) }));
      try {
        await action();
      } catch (e) {
        if (maybeDone(e)) mark('unknown');
        if (maybeDone(e) || mustReread(e)) void reload();
        throw e;
      }
      mark(kind);
      setLast({ ids });
      void reload();
    },
  };
}
type Gestes = ReturnType<typeof useGestes>;

/** Destinataire à accepter : son texte, une case décochée, puis la validation. Texte changé entre-temps : relu, case décochée. */
function Accept({ offer, onAccept }: { offer: Offer; onAccept: (version: string) => Promise<unknown> }) {
  const { t: tf } = useDictionary();
  /** Empreinte du texte lu au moment de cocher. */
  const [seen, setSeen] = useState<string | null>(null);
  const ticked = seen === offer.version;
  const accept = useMutation({ mutationFn: () => onAccept(offer.version), onError: (e) => mustReread(e) && setSeen(null) });
  return (
    <div className="flex flex-col items-start gap-3">
      <CaseAccord checked={ticked} onChange={(v) => setSeen(v ? offer.version : null)}>
        {offer.text}
      </CaseAccord>
      {accept.error && <p role="alert" className="text-sm text-danger">{errorMessage(accept.error)}</p>}
      <Button size="sm" isDisabled={!ticked} isPending={accept.isPending} onPress={() => accept.mutate()} aria-label={tf('espace.accords.donner_a', 'Donner mon accord pour {nom}', { nom: offer.name })} className="min-h-11 bg-brand px-4 font-semibold text-white">
        {tf('espace.accords.donner', 'Donner mon accord')}
      </Button>
    </div>
  );
}

/** Un destinataire : accord en vigueur (à retirer), ou à donner. `offer` absent : plus rien à accepter ici. */
export function AccordLigne({ id, gestes, name, link, given, withdrawn, offer, onAccept, onWithdraw, reload }: { id: string; gestes: Gestes; name: string; link?: ReactNode; given: string | null; withdrawn?: string | null; offer: Offer | null; onAccept: (version: string) => Promise<unknown>; onWithdraw: () => Promise<unknown>; reload: () => Promise<unknown> }) {
  const { t: tf } = useDictionary();
  const status = useRef<HTMLParagraphElement>(null);
  const now = gestes.outcome(id);
  const since = now?.kind === 'given' ? now.at : now?.kind === 'withdrawn' ? null : given;
  const ended = now?.kind === 'withdrawn' ? now.at : withdrawn;
  const { last } = gestes;
  useEffect(() => {
    if (last?.ids[0] !== id) return;
    // Le bouton utilisé a disparu ; la fenêtre de confirmation se ferme encore, et rendrait le focus à rien
    const timers = [0, 150, 300].map((ms) => setTimeout(() => {
      if (!document.activeElement || document.activeElement === document.body || ms === 0) status.current?.focus();
    }, ms));
    return () => timers.forEach(clearTimeout);
  }, [last, id]);
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-ink">{link ?? name}</p>
          <p ref={status} tabIndex={-1} role="status" className={`flex items-center gap-1 text-sm ${now?.kind === 'unknown' ? 'text-danger' : since ? 'text-ok' : 'text-subtle'}`}>
            {now?.kind === 'unknown' ? (
              tf('espace.accords.etat_inconnu', 'Nous ne savons pas si votre choix a été enregistré. Rechargez pour voir l’état exact.')
            ) : since ? (
              <><CheckCircle size={16} weight="fill" className="shrink-0" aria-hidden /> {tf('espace.accords.donne_le', 'Accord donné le {date}', { date: formatDate(since) })}</>
            ) : ended ? (
              tf('espace.accords.retire_le', 'Accord retiré le {date}', { date: formatDate(ended) })
            ) : (
              tf('espace.accords.pas_donne', 'Accord non donné : vos coordonnées ne lui sont pas transmises.')
            )}
          </p>
          {now?.kind === 'unknown' && <Button size="sm" variant="outline" className="mt-2 min-h-11" onPress={() => void reload()}>{tf('espace.accords.recharger', 'Recharger')}</Button>}
        </div>
        {since && (
          <ConfirmButton
            label={tf('espace.accords.retirer', 'Retirer mon accord')}
            name={tf('espace.accords.retirer_a', 'Retirer mon accord pour {nom}', { nom: name })}
            title={tf('espace.accords.retirer_question', 'Retirer votre accord ?')}
            text={tf('espace.accords.retirer_texte', 'Wisal ne transmettra plus rien à {nom} pour cette demande. Ce qui a déjà été transmis ne peut pas être repris.', { nom: name })}
            onConfirm={() => gestes.run([id], 'withdrawn', onWithdraw)}
          />
        )}
      </div>
      {!since && offer && <Accept offer={offer} onAccept={(version) => gestes.run([id], 'given', () => onAccept(version))} />}
    </li>
  );
}

type Props = {
  data: LeadConsents;
  /** Date ou numéro de la dernière lecture réussie de `data`. */
  readAt: number;
  closed?: boolean;
  grant: (partnerId: string, version: string) => Promise<unknown>;
  /** null : tous les accords. */
  withdraw: (partnerId: string | null) => Promise<unknown>;
  reload: () => Promise<unknown>;
};
/** Accord général d'avant, suivi comme une ligne. */
const GENERAL = 'general';

/** Accords d'une demande : ceux que l'équipe demande, ceux donnés, ceux retirés. Même écran dans l'espace et par le lien reçu par e-mail. */
export function AccordsDonnes({ data, readAt, closed = false, grant, withdraw, reload }: Props) {
  const { t: tf } = useDictionary();
  const gestes = useGestes(readAt, reload);
  const asked = closed ? [] : data.consentRequests;
  // Un partenaire retiré puis accepté de nouveau a plusieurs lignes : la plus récente dit l'état ; une demande en cours passe avant
  const rows = data.consents.filter((c, i) => data.consents.findIndex((x) => x.partnerId === c.partnerId) === i && !asked.some((r) => r.partnerId === c.partnerId));
  // Une seule liste : une ligne qui passe de « demandé » à « donné » reste la même, et garde le focus
  const lines = [
    ...asked.map((r) => ({ id: r.partnerId, name: r.partnerName, given: null, withdrawn: null, offer: { name: r.partnerName, version: r.version, text: r.text } })),
    ...rows.map((c) => ({ id: c.partnerId, name: c.partnerName, given: c.withdrawnAt ? null : c.grantedAt, withdrawn: c.withdrawnAt, offer: c.offer && !closed ? { name: c.partnerName, ...c.offer } : null })),
  ];
  const active = lines.filter((l) => (gestes.outcome(l.id) ? gestes.outcome(l.id)!.kind !== 'withdrawn' : l.given)).map((l) => l.id);
  const general = gestes.outcome(GENERAL)?.kind === 'withdrawn' ? null : data.generalConsentAt;
  if (!lines.length && !general) return <p className="text-sm text-subtle">{tf('espace.accords.aucun', 'Vous n’avez donné aucun accord : vos coordonnées ne sont transmises à aucun partenaire.')}</p>;
  return (
    <div className="flex flex-col gap-4">
      {asked.some((r) => !gestes.outcome(r.partnerId)) && <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">{tf('espace.accords.demande', 'Wisal vous demande votre accord avant de transmettre votre demande. Vous êtes libre de refuser : il suffit de ne rien cocher.')}</p>}
      <ul className="divide-y divide-line">
        {lines.map((l) => (
          <AccordLigne key={l.id} {...l} gestes={gestes} onAccept={(v) => grant(l.id, v)} onWithdraw={() => withdraw(l.id)} reload={reload} />
        ))}
      </ul>
      {general && <p className="text-sm text-subtle">{tf('espace.accords.general', 'Vous aviez donné un accord général le {date}. Il ne permet plus aucune transmission : chaque partenaire doit maintenant être accepté par son nom.', { date: formatDate(general) })}</p>}
      {(active.length > 1 || general) && (
        <div className="self-start">
          <ConfirmButton
            label={tf('espace.accords.tout_retirer', 'Retirer tous mes accords')}
            name={tf('espace.accords.tout_retirer', 'Retirer tous mes accords')}
            title={tf('espace.accords.tout_retirer_question', 'Retirer tous vos accords ?')}
            text={tf('espace.accords.tout_retirer_texte', 'Wisal ne transmettra plus rien à aucun partenaire pour cette demande. Ce qui a déjà été transmis ne peut pas être repris.')}
            onConfirm={() => gestes.run([...active, GENERAL], 'withdrawn', () => withdraw(null))}
          />
        </div>
      )}
    </div>
  );
}
