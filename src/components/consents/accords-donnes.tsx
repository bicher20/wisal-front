'use client';

import { Button } from '@heroui/react';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { errorMessage } from '@/lib/auth';
import { mustReread, type LeadConsents, type Offer } from '@/lib/consents';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';
import { CaseAccord } from './case-accord';

/** Destinataire à accepter : son texte, une case décochée, puis la validation. Texte changé entre-temps : relu, case décochée. */
function Accept({ offer, onAccept, reload }: { offer: Offer; onAccept: (version: string) => Promise<unknown>; reload: () => Promise<unknown> }) {
  const { t: tf } = useDictionary();
  /** Empreinte du texte lu au moment de cocher. */
  const [seen, setSeen] = useState<string | null>(null);
  const ticked = seen === offer.version;
  const accept = useMutation({
    mutationFn: () => onAccept(offer.version),
    onSuccess: reload,
    onError: (e) => {
      if (!mustReread(e)) return;
      setSeen(null);
      void reload();
    },
  });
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
export function AccordLigne({ name, link, since, withdrawn, offer, onAccept, onWithdraw, reload }: { name: string; link?: ReactNode; since: string | null; withdrawn?: string | null; offer: Offer | null; onAccept: (version: string) => Promise<unknown>; onWithdraw: () => Promise<unknown>; reload: () => Promise<unknown> }) {
  const { t: tf } = useDictionary();
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-ink">{link ?? name}</p>
          {since ? (
            <p className="flex items-center gap-1 text-sm text-ok"><CheckCircle size={16} weight="fill" aria-hidden /> {tf('espace.accords.donne_le', 'Accord donné le {date}', { date: formatDate(since) })}</p>
          ) : (
            <p className="text-sm text-subtle">{withdrawn ? tf('espace.accords.retire_le', 'Accord retiré le {date}', { date: formatDate(withdrawn) }) : tf('espace.accords.pas_donne', 'Accord non donné : vos coordonnées ne lui sont pas transmises.')}</p>
          )}
        </div>
        {since && (
          <ConfirmButton
            label={tf('espace.accords.retirer', 'Retirer mon accord')}
            name={tf('espace.accords.retirer_a', 'Retirer mon accord pour {nom}', { nom: name })}
            title={tf('espace.accords.retirer_question', 'Retirer votre accord ?')}
            text={tf('espace.accords.retirer_texte', 'Wisal ne transmettra plus rien à {nom} pour cette demande. Ce qui a déjà été transmis ne peut pas être repris.', { nom: name })}
            onConfirm={async () => {
              await onWithdraw();
              await reload();
            }}
          />
        )}
      </div>
      {!since && offer && <Accept key={name} offer={offer} onAccept={onAccept} reload={reload} />}
    </li>
  );
}

/** Accords d'une demande : ceux que l'équipe demande, ceux donnés, ceux retirés. Même écran dans l'espace et par le lien reçu par e-mail. */
export function AccordsDonnes({ data, closed = false, grant, withdraw, reload }: { data: LeadConsents; closed?: boolean; grant: (partnerId: string, version: string) => Promise<unknown>; /** null : tous les accords. */ withdraw: (partnerId: string | null) => Promise<unknown>; reload: () => Promise<unknown> }) {
  const { t: tf } = useDictionary();
  const asked = closed ? [] : data.consentRequests;
  // Un partenaire retiré puis accepté de nouveau a plusieurs lignes : la plus récente dit l'état ; une demande en cours passe avant
  const rows = data.consents.filter((c, i) => data.consents.findIndex((x) => x.partnerId === c.partnerId) === i && !asked.some((r) => r.partnerId === c.partnerId));
  const active = rows.filter((c) => !c.withdrawnAt).length;
  if (!asked.length && !rows.length && !data.generalConsentAt)
    return <p className="text-sm text-subtle">{tf('espace.accords.aucun', 'Vous n’avez donné aucun accord : vos coordonnées ne sont transmises à aucun partenaire.')}</p>;
  return (
    <div className="flex flex-col gap-4">
      {asked.length > 0 && <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">{tf('espace.accords.demande', 'Wisal vous demande votre accord avant de transmettre votre demande. Vous êtes libre de refuser : il suffit de ne rien cocher.')}</p>}
      <ul className="divide-y divide-line">
        {asked.map((r) => (
          <AccordLigne key={r.partnerId} name={r.partnerName} since={null} offer={{ name: r.partnerName, version: r.version, text: r.text }} onAccept={(v) => grant(r.partnerId, v)} onWithdraw={() => withdraw(r.partnerId)} reload={reload} />
        ))}
        {rows.map((c) => (
          <AccordLigne key={c.partnerId} name={c.partnerName} since={c.withdrawnAt ? null : c.grantedAt} withdrawn={c.withdrawnAt} offer={c.offer && !closed ? { name: c.partnerName, ...c.offer } : null} onAccept={(v) => grant(c.partnerId, v)} onWithdraw={() => withdraw(c.partnerId)} reload={reload} />
        ))}
      </ul>
      {data.generalConsentAt && <p className="text-sm text-subtle">{tf('espace.accords.general', 'Vous aviez donné un accord général le {date}. Il ne permet plus aucune transmission : chaque partenaire doit maintenant être accepté par son nom.', { date: formatDate(data.generalConsentAt) })}</p>}
      {(active > 1 || data.generalConsentAt) && (
        <div className="self-start">
          <ConfirmButton
            label={tf('espace.accords.tout_retirer', 'Retirer tous mes accords')}
            name={tf('espace.accords.tout_retirer', 'Retirer tous mes accords')}
            title={tf('espace.accords.tout_retirer_question', 'Retirer tous vos accords ?')}
            text={tf('espace.accords.tout_retirer_texte', 'Wisal ne transmettra plus rien à aucun partenaire pour cette demande. Ce qui a déjà été transmis ne peut pas être repris.')}
            onConfirm={async () => {
              await withdraw(null);
              await reload();
            }}
          />
        </div>
      )}
    </div>
  );
}
