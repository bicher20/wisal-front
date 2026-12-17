'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { LeadRow } from '@/components/account/lead-row';
import type { MyLead } from '@/lib/account';
import { clientFetch } from '@/lib/api';

export default function Requests() {
  const q = useQuery({ queryKey: ['my-requests'], queryFn: () => clientFetch<{ items: MyLead[] }>('/api/leads/mine') });
  return (
    <>
      <PageTitle title="Mes demandes" subtitle="Chaque demande est suivie par un conseiller Wisal. Vous êtes rappelé sous 2 heures ouvrées." />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : q.isError ? (
        <p role="alert" className="text-sm text-danger">Impossible de charger vos demandes. Réessayez dans un instant.</p>
      ) : q.data.items.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] border border-line bg-card">
          {q.data.items.map((l) => (
            <LeadRow key={l.id} lead={l} />
          ))}
        </ul>
      ) : (
        <EmptyState title="Aucune demande" text="Contactez une annonce ou faites une demande de financement : elle apparaîtra ici avec son avancement." action={<Link href="/immo" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white">Voir les annonces</Link>} />
      )}
    </>
  );
}
