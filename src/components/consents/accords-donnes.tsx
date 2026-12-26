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
import { readStart, tick } from '@/lib/reading-order';
import { CaseAccord } from './case-accord';

/** Ce que l'on sait d'un accord depuis la fin du geste (`end`), tant qu'aucune lecture commencée après n'est arrivée. */
type Outcome = { kind: 'given' | 'withdrawn' | 'unknown'; at: string; end: number };
/** Réponse perdue ou panne : l'API a pu enregistrer le geste. Un refus net (4xx), lui, n'a rien changé. */
const maybeDone = (e: unknown) => !(e instanceof ApiError) || e.status >= 500 || e.status === 408 || e.status === 0;

/**
 * Gestes sur des accords (A19, N1) : l'écran dit tout de suite ce qui vient d'être fait, ou que l'état est inconnu, jamais
 * l'ancien état. Même règle pour les trois écrans : le résultat reste affiché jusqu'à une lecture commencée après sa fin (Q1).
 * `data` vient de `readInOrder` ; `reload` relit et échoue si la lecture échoue.
 */
export function useGestes(data: object | null | undefined, reload: () => Promise<unknown>) {
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  /** Dernière ligne touchée : son état reçoit le focus et est annoncé (N6). */
  const [last, setLast] = useState<{ ids: string[] } | null>(null);
  return {
    outcome: (id: string): Outcome | undefined => (outcomes[id] && (!data || readStart(data) < outcomes[id].end) ? outcomes[id] : undefined),
    last,
    /** « Recharger » : cette lecture-ci dira l'état, quoi qu'il arrive aux précédentes. */
    reread: async () => {
      setOutcomes((o) => Object.fromEntries(Object.entries(o).map(([id, x]) => [id, x.kind === 'unknown' && x.end === Infinity ? { ...x, end: tick() } : x])));
      await reload();
    },
    run: async (ids: string[], kind: 'given' | 'withdrawn', action: () => Promise<unknown>) => {
      const mark = (k: Outcome['kind'], end: number) => setOutcomes((o) => ({ ...o, ...Object.fromEntries(ids.map((id) => [id, { kind: k, at: new Date().toISOString(), end }])) }));
      const quiet = () => void reload().catch(() => undefined);
      const used = document.activeElement;
      try {
        await action();
      } catch (e) {
        if (maybeDone(e)) {
          // L'API peut enregistrer encore : lue trop tôt, elle dirait l'ancien état. Inconnu jusqu'à une lecture faite un peu après (Q5)
          mark('unknown', Infinity);
          setTimeout(() => {
            setOutcomes((o) => ({ ...o, ...Object.fromEntries(ids.filter((id) => o[id]?.kind === 'unknown' && o[id].end === Infinity).map((id) => [id, { ...o[id]!, end: tick() }])) }));
            quiet();
          }, SETTLE);
        } else if (mustReread(e)) quiet();
        throw e;
      }
      mark(kind, tick());
      // Focus sur le résultat, sauf si la personne est passée à autre chose pendant l'envoi (Q3)
      const now = document.activeElement;
      if (!now || now === document.body || (now === used && now.tagName === 'BUTTON')) setLast({ ids });
      quiet();
    },
  };
}
type Gestes = ReturnType<typeof useGestes>;
/** Temps laissé à l'API pour finir un geste dont la réponse s'est perdue. */
const SETTLE = 3_000;
/** Attente maximale de « Recharger ». Une réponse plus tardive met quand même l'état à jour. */
const REREAD_TIMEOUT = 15_000;
function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const silence = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('REREAD_TIMEOUT')), ms);
  });
  return Promise.race([work, silence]).finally(() => clearTimeout(timer));
}

/** « Recharger » : occupé pendant la lecture, puis la raison d'un échec (Q2) ; abandonné après 15 secondes sans réponse (R1). */
function Reread({ reread }: { reread: () => Promise<unknown> }) {
  const { t: tf } = useDictionary();
  const run = useMutation({ mutationFn: () => withTimeout(reread(), REREAD_TIMEOUT) });
  return (
    <>
      <Button size="sm" variant="outline" className="mt-2 min-h-11" isPending={run.isPending} onPress={() => run.mutate()}>{tf('espace.accords.recharger', 'Recharger')}</Button>
      {run.error && <p role="alert" className="mt-2 text-sm text-danger">{tf('espace.accords.recharger_echec', 'L’état n’a pas pu être relu.')} {errorMessage(run.error)}</p>}
    </>
  );
}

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
export function AccordLigne({ id, gestes, name, link, given, withdrawn, offer, onAccept, onWithdraw }: { id: string; gestes: Gestes; name: string; link?: ReactNode; given: string | null; withdrawn?: string | null; offer: Offer | null; onAccept: (version: string) => Promise<unknown>; onWithdraw: () => Promise<unknown> }) {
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
          {now?.kind === 'unknown' && <Reread reread={gestes.reread} />}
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
  /** Ce que la lecture a rendu (`readInOrder`), si `data` en est extrait. */
  reading?: object;
  closed?: boolean;
  grant: (partnerId: string, version: string) => Promise<unknown>;
  /** null : tous les accords. */
  withdraw: (partnerId: string | null) => Promise<unknown>;
  /** Relit, et échoue si la lecture échoue. */
  reload: () => Promise<unknown>;
};
/** Accord général d'avant, suivi comme une ligne. */
const GENERAL = 'general';

/** Accords d'une demande : ceux que l'équipe demande, ceux donnés, ceux retirés. Même écran dans l'espace et par le lien reçu par e-mail. */
export function AccordsDonnes({ data, reading = data, closed = false, grant, withdraw, reload }: Props) {
  const { t: tf } = useDictionary();
  const gestes = useGestes(reading, reload);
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
          <AccordLigne key={l.id} {...l} gestes={gestes} onAccept={(v) => grant(l.id, v)} onWithdraw={() => withdraw(l.id)} />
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
