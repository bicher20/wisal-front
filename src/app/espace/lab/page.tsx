'use client';

import { ChatCircleDots, Plus } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { StatusBadge } from '@/components/lab/status-badge';
import { clientFetch } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useMyLabs } from '@/lib/lab/hooks';
import { formatTeeth } from '@/lib/lab/teeth';
import type { OrderListItem } from '@/lib/lab/types';
import { useMe } from '@/lib/session';

type Tab = 'dentist' | 'lab';

export default function LabSpace() {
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
    refetchInterval: 30_000,
    queryFn: () => clientFetch<{ items: OrderListItem[]; total: number }>(`/api/lab/orders?as=${current}${status === 'open' ? '&status=open' : ''}`),
  });

  return (
    <>
      <PageTitle
        title="Laboratoire"
        subtitle={isLab ? 'Bons de travail reçus par votre laboratoire et votre fiche dans l’annuaire des laboratoires.' : 'Vos bons de travail envoyés aux laboratoires et leur avancement.'}
        action={
          isDentist ? (
            <Link href="/espace/lab/nouveau" className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-ink">
              <Plus size={18} aria-hidden /> Nouveau bon de travail
            </Link>
          ) : isLab ? (
            <Link href="/espace/lab/fiche" className="inline-flex h-11 items-center rounded-xl border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-page">
              Ma fiche laboratoire
            </Link>
          ) : null
        }
      />
      {isLab && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {labs.data!.items.map((l) => (
            <p key={l.id} className="text-sm text-subtle">
              <strong className="text-ink">{l.name}</strong> ·{' '}
              {l.verificationStatus === 'approved' ? <span className="font-semibold text-ok">Vérifié</span> : l.verificationStatus === 'pending' ? 'en cours de vérification (les praticiens pourront vous envoyer des bons après validation)' : <span className="text-danger">vérification refusée</span>}
            </p>
          ))}
          {isDentist && (
            <Link href="/espace/lab/fiche" className="text-sm font-semibold text-brand-ink hover:underline">Ma fiche laboratoire</Link>
          )}
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {isLab && isDentist ? (
          <div role="tablist" aria-label="Bons de travail" className="flex gap-1 rounded-full bg-card p-1 shadow-card">
            {(
              [
                ['dentist', 'Envoyés'],
                ['lab', 'Reçus'],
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
          Afficher aussi les bons livrés ou annulés
        </label>
      </div>
      {orders.isPending || labs.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : orders.isError ? (
        <p role="alert" className="text-sm text-danger">Impossible de charger les bons de travail.</p>
      ) : orders.data.items.length === 0 ? (
        current === 'lab' ? (
          <EmptyState title="Aucun bon de travail" text="Les bons envoyés par les praticiens apparaîtront ici. Complétez votre fiche pour être trouvé dans l’annuaire." action={<Link href="/espace/lab/fiche" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white">Compléter ma fiche</Link>} />
        ) : isDentist ? (
          <EmptyState title="Aucun bon de travail" text="Choisissez un laboratoire vérifié et envoyez votre premier bon de travail : schéma dentaire, teinte, fichiers STL." action={<Link href="/lab" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white">Trouver un laboratoire</Link>} />
        ) : (
          <EmptyState title="Réservé aux praticiens et laboratoires" text="Les bons de travail sont envoyés par les comptes praticiens. Vous êtes un laboratoire ? Créez un compte laboratoire pour apparaître dans l’annuaire." action={<Link href="/inscription" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white">Créer un compte</Link>} />
        )
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] border border-line bg-card">
          {orders.data.items.map((o) => (
            <li key={o.id}>
              <Link href={`/espace/lab/commandes/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-page">
                <span className="min-w-0">
                  <span className="block font-semibold text-ink">
                    {o.workTypeLabel}
                    {o.teeth.length > 0 && <span className="font-normal text-subtle"> · dents {formatTeeth(o.teeth)}</span>}
                  </span>
                  <span className="text-xs text-subtle">
                    {o.reference} · patient {o.patientRef} · {current === 'lab' ? o.dentistName : o.labName} · {formatDate(o.updatedAt)}
                    {o.dueDate && ` · souhaité le ${formatDate(o.dueDate)}`}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  {o.unreadMessages > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white" aria-label={`${o.unreadMessages} message(s) non lu(s)`}>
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
