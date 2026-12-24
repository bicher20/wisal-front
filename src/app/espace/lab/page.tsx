'use client';

import { StaleNotice } from '@/components/stale-notice';
import { useDictionary } from '@/lib/content/use-dictionary';
import { ChatCircleDots, Plus } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { StatusBadge } from '@/components/lab/status-badge';
import { pollUnlessRefused } from '@/lib/query-client';
import { clientFetch } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useMyLabs } from '@/lib/lab/hooks';
import { formatTeeth } from '@/lib/lab/teeth';
import type { OrderListItem } from '@/lib/lab/types';
import { useMe } from '@/lib/session';

type Tab = 'dentist' | 'lab';

export default function LabSpace() {
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const labs = useMyLabs(!!me);
  const isLab = (labs.data?.items.length ?? 0) > 0;
  const isDentist = me?.accountType === 'practitioner';
  const [tab, setTab] = useState<Tab | null>(null);
  const current: Tab = tab ?? (isLab && !isDentist ? 'lab' : 'dentist');
  const [status, setStatus] = useState<'open' | 'all'>('open');
  const orders = useQuery({
    queryKey: ['lab-orders', current, status],
    enabled: !!me && !labs.isPending,
    refetchInterval: pollUnlessRefused(30_000),
    queryFn: () => clientFetch<{ items: OrderListItem[]; total: number }>(`/api/lab/orders?as=${current}${status === 'open' ? '&status=open' : ''}`),
  });

  return (
    <>
      <PageTitle
        title={tf('espace.labo.laboratoire', 'Laboratoire')}
        subtitle={isLab ? tf('espace.labo.bons_de_travail_recus_par_votre', 'Bons de travail reçus par votre laboratoire et votre fiche dans l’annuaire des laboratoires.') : tf('espace.labo.vos_bons_de_travail_envoyes_aux', 'Vos bons de travail envoyés aux laboratoires et leur avancement.')}
        action={
          isDentist ? (
            <Link href="/espace/lab/nouveau" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover">
              <Plus size={18} aria-hidden />{' ' + tf('espace.labo.nouveau_bon_de_travail', 'Nouveau bon de travail')}</Link>
          ) : isLab ? (
            <Link href="/espace/lab/fiche" className="inline-flex h-11 items-center rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-page">
              {tf('espace.labo.ma_fiche_laboratoire', 'Ma fiche laboratoire')}</Link>
          ) : null
        }
      />
      {isLab && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {labs.data!.items.map((l) => (
            <p key={l.id} className="text-sm text-subtle">
              <strong className="text-ink">{l.name}</strong> ·{' '}
              {l.verificationStatus === 'approved' ? <span className="font-semibold text-ok">{tf('espace.labo.verifie', 'Vérifié')}</span> : l.verificationStatus === 'pending' ? tf('espace.labo.en_cours_de_verification_les_praticiens', 'en cours de vérification (les praticiens pourront vous envoyer des bons après validation)') : <span className="text-danger">{tf('espace.labo.verification_refusee', 'vérification refusée')}</span>}
            </p>
          ))}
          {isDentist && (
            <Link href="/espace/lab/fiche" className="text-sm font-semibold text-brand-ink hover:underline">{tf('espace.labo.ma_fiche_laboratoire', 'Ma fiche laboratoire')}</Link>
          )}
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {isLab && isDentist ? (
          <div role="tablist" aria-label={tf('espace.labo.bons_de_travail', 'Bons de travail')} className="flex gap-1 rounded-full bg-card p-1 shadow-card">
            {(
              [
                ['dentist', tf('espace.labo.onglet_envoyes', 'Envoyés')],
                ['lab', tf('espace.labo.onglet_recus', 'Reçus')],
              ] as const
            ).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={current === k} onClick={() => setTab(k)} className={`h-10 rounded-full px-4 text-sm font-semibold ${current === k ? 'bg-brand text-white' : 'text-subtle hover:text-ink'}`}>
                {l}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        <label className="flex items-center gap-2 text-sm text-subtle">
          <input type="checkbox" checked={status === 'all'} onChange={(e) => setStatus(e.target.checked ? 'all' : 'open')} className="size-4 accent-[var(--accent)]" />
          {tf('espace.labo.afficher_aussi_les_bons_livres_ou', 'Afficher aussi les bons livrés ou annulés')}</label>
      </div>
      <StaleNotice query={orders} />
      {orders.isPending || labs.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : !orders.data ? (
        <p role="alert" className="text-sm text-danger">{tf('espace.labo.impossible_de_charger_les_bons_de', 'Impossible de charger les bons de travail.')}</p>
      ) : orders.data.items.length === 0 ? (
        current === 'lab' ? (
          <EmptyState title={tf('espace.labo.aucun_bon_de_travail', 'Aucun bon de travail')} text={tf('espace.labo.les_bons_envoyes_par_les_praticiens', 'Les bons envoyés par les praticiens apparaîtront ici. Complétez votre fiche pour être trouvé dans l’annuaire.')} action={<Link href="/espace/lab/fiche" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.labo.completer_ma_fiche', 'Compléter ma fiche')}</Link>} />
        ) : isDentist ? (
          <EmptyState title={tf('espace.labo.aucun_bon_de_travail', 'Aucun bon de travail')} text={tf('espace.labo.choisissez_un_laboratoire_verifie_et', 'Choisissez un laboratoire vérifié et envoyez votre premier bon de travail : schéma dentaire, teinte, fichiers STL.')} action={<Link href="/lab" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.labo.trouver_un_laboratoire', 'Trouver un laboratoire')}</Link>} />
        ) : (
          <EmptyState title={tf('espace.labo.reserve_aux_praticiens_et_laboratoires', 'Réservé aux praticiens et laboratoires')} text={tf('espace.labo.les_bons_de_travail_sont_envoyes_par_les', 'Les bons de travail sont envoyés par les comptes praticiens. Vous êtes un laboratoire ? Créez un compte laboratoire pour apparaître dans l’annuaire.')} action={<Link href="/inscription" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.labo.creer_un_compte', 'Créer un compte')}</Link>} />
        )
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] shadow-card bg-card">
          {orders.data.items.map((o) => (
            <li key={o.id}>
              <Link href={`/espace/lab/commandes/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-page">
                <span className="min-w-0">
                  <span className="block font-semibold text-ink">
                    {o.workTypeLabel}
                    {o.teeth.length > 0 && <span className="font-normal text-subtle">{' ' + tf('espace.labo.dents', '· dents') + ' '}{formatTeeth(o.teeth)}</span>}
                  </span>
                  <span className="text-xs text-subtle">
                    {o.reference}{' ' + tf('espace.labo.patient', '· patient') + ' '}{o.patientRef} · {current === 'lab' ? o.dentistName : o.labName} · {formatDate(o.updatedAt)}
                    {o.dueDate && tf('espace.labo.souhaite_le_formatdate', ' · souhaité le {formatDate}', { formatDate: formatDate(o.dueDate) })}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  {o.unreadMessages > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white" aria-label={tf('espace.labo.unreadmessages_message_s_non_lu_s', '{unreadMessages} message(s) non lu(s)', { unreadMessages: o.unreadMessages })}>
                      <ChatCircleDots size={14} aria-hidden /> {o.unreadMessages}
                    </span>
                  )}
                  <StatusBadge status={o.status} label={o.statusLabel} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
