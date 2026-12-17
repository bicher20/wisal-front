'use client';

import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { PageTitle } from '@/components/account/account-shell';
import { LeadRow } from '@/components/account/lead-row';
import type { MyLead } from '@/lib/account';
import { clientFetch } from '@/lib/api';
import { useMe } from '@/lib/session';

export default function Overview() {
  const { data: me } = useMe();
  const leads = useQuery({ queryKey: ['my-requests'], queryFn: () => clientFetch<{ items: MyLead[] }>('/api/leads/mine') });
  const favs = useQuery({ queryKey: ['favorites'], queryFn: () => clientFetch<{ items: unknown[] }>('/api/favorites') });
  const unread = useQuery({ queryKey: ['chat-unread'], queryFn: () => clientFetch<{ unread: number }>('/api/chat/unread') });
  const open = leads.data?.items.filter((l) => l.status !== 'closed').length;
  const stats = [
    { label: 'Demandes en cours', value: open, href: '/espace/demandes' },
    { label: 'Messages non lus', value: unread.data?.unread, href: '/espace/messages' },
    { label: 'Annonces sauvegardées', value: favs.data?.items.length, href: '/espace/favoris' },
    { label: 'Crédits CV', value: me?.credits, href: '/espace/credits' },
  ];
  return (
    <>
      <PageTitle title={`Bonjour ${me?.firstName ?? ''}`} subtitle="Retrouvez ici vos demandes, vos échanges avec l’équipe Wisal et vos annonces sauvegardées." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-[var(--radius)] border border-line bg-card p-4 transition-colors hover:border-line-strong">
            <p className="font-display text-3xl font-bold text-ink">{s.value ?? <span className="inline-block h-8 w-8 animate-pulse rounded bg-page" />}</p>
            <p className="mt-1 text-sm text-subtle">{s.label}</p>
          </Link>
        ))}
      </div>
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">Dernières demandes</h2>
          <Link href="/espace/demandes" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
            Tout voir <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
        {leads.isPending ? (
          <div className="h-40 animate-pulse rounded-[var(--radius)] bg-card" />
        ) : leads.data?.items.length ? (
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] border border-line bg-card">
            {leads.data.items.slice(0, 5).map((l) => (
              <LeadRow key={l.id} lead={l} />
            ))}
          </ul>
        ) : (
          <p className="rounded-[var(--radius)] border border-line bg-card p-6 text-sm text-subtle">
            Aucune demande pour l’instant. <Link href="/immo" className="font-semibold text-brand-ink hover:underline">Parcourir les annonces Immo</Link>
          </p>
        )}
      </section>
    </>
  );
}
