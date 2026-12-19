'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { ArrowRight, CaretRight } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { PageTitle } from '@/components/account/account-shell';
import { LeadRow } from '@/components/account/lead-row';
import type { MyLead } from '@/lib/account';
import { quickActionsFor } from '@/lib/account-actions';
import { clientFetch } from '@/lib/api';
import { useMe } from '@/lib/session';

export default function Overview() {
  const { t: tf, tm } = useDictionary();
  const { data: me } = useMe();
  const leads = useQuery({ queryKey: ['my-requests'], queryFn: () => clientFetch<{ items: MyLead[] }>('/api/leads/mine') });
  const favs = useQuery({ queryKey: ['favorites'], queryFn: () => clientFetch<{ items: unknown[] }>('/api/favorites') });
  const unread = useQuery({ queryKey: ['chat-unread'], queryFn: () => clientFetch<{ unread: number }>('/api/chat/unread') });
  const open = leads.data?.items.filter((l) => l.status !== 'closed').length;
  const stats = [
    { label: tf('espace.apercu.demandes_en_cours', 'Demandes en cours'), value: open, href: '/espace/demandes' },
    { label: tf('espace.apercu.messages_non_lus', 'Messages non lus'), value: unread.data?.unread, href: '/espace/messages' },
    { label: tf('espace.apercu.annonces_sauvegardees', 'Annonces sauvegardées'), value: favs.data?.items.length, href: '/espace/favoris' },
    ...(me?.accountType === 'practitioner' ? [{ label: tf('espace.apercu.credits_cv', 'Crédits CV'), value: me.credits, href: '/espace/credits' }] : []),
  ];
  return (
    <>
      <PageTitle title={tf('espace.apercu.bonjour_v', 'Bonjour {prenom}', { prenom: me?.firstName ?? '' })} subtitle={tf('espace.apercu.retrouvez_ici_vos_demandes_vos_echanges', 'Retrouvez ici vos demandes, vos échanges avec l’équipe Wisal et vos annonces sauvegardées.')} />
      {me && (
        <section className="mb-8" aria-labelledby="actions-rapides">
          <h2 id="actions-rapides" className="mb-3 text-lg font-bold text-ink">{tf('espace.apercu.que_voulez_vous_faire', 'Que voulez-vous faire ?')}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {quickActionsFor(me.accountType).map((a, i) => (
              <li key={a.href}>
                <Link
                  href={a.href}
                  className={`flex min-h-16 items-center justify-between gap-3 rounded-[var(--radius)] border p-4 transition-colors ${i === 0 ? 'border-brand bg-brand-soft hover:bg-card' : 'border-line bg-card hover:border-line-strong'}`}
                >
                  <span className="flex flex-col">
                    <span className="font-semibold text-ink">{tm(a.label)}</span>
                    <span className="text-sm text-subtle">{tm(a.hint)}</span>
                  </span>
                  <CaretRight size={18} className="shrink-0 text-brand-ink" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className={`grid grid-cols-2 gap-3 ${stats.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-[var(--radius)] border border-line bg-card p-4 transition-colors hover:border-line-strong">
            <p className="font-display text-3xl font-bold text-ink">{s.value ?? <span className="inline-block h-8 w-8 animate-pulse rounded bg-page" />}</p>
            <p className="mt-1 text-sm text-subtle">{s.label}</p>
          </Link>
        ))}
      </div>
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">{tf('espace.apercu.dernieres_demandes', 'Dernières demandes')}</h2>
          <Link href="/espace/demandes" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
            {tf('espace.apercu.tout_voir', 'Tout voir') + ' '}<ArrowRight size={14} aria-hidden />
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
            {tf('espace.apercu.aucune_demande_pour_l_instant_vos', 'Aucune demande pour l’instant. Vos contacts d’annonces, demandes de financement et de devis apparaîtront ici, avec la réponse de l’équipe Wisal.')}</p>
        )}
      </section>
    </>
  );
}
