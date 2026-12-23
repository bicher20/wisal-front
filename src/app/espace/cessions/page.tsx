'use client';

import { StaleNotice } from '@/components/stale-notice';
import { useDictionary } from '@/lib/content/use-dictionary';
import { ChatCircleText, Eye, FolderOpen, Plus, UsersThree } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { MyAdCard, MyAdsSkeleton, useAdActions, useAdsTexts, useFocusParams, type MyAd } from '@/components/account/my-ads';
import { FeatureListing, featuredUntil, usePromotionData } from '@/components/promotions/feature-listing';
import { clientFetch } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import { useMe } from '@/lib/session';
import type { TransferMeta } from '@/lib/transfer/types';

type MyTransfer = MyAd & {
  slug: string;
  transaction: string;
  city: string;
  district: string | null;
  price: number | null;
  viewsCount: number;
  contactsCount: number;
};

const KEY = ['my-transfer-listings'] as const;

/** Mes annonces de cession : même liste et mêmes actions que « Mes annonces » (Immo), annonce anonyme. */
export default function MyTransferListings() {
  const { tx } = useAdsTexts();
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const q = useQuery({ queryKey: KEY, queryFn: () => clientFetch<{ items: MyTransfer[] }>('/api/transfer/my-listings') });
  const meta = useQuery({ queryKey: ['transfer-meta'], queryFn: () => clientFetch<TransferMeta>('/api/transfer/meta'), staleTime: 3_600_000 });
  const act = useAdActions('/api/transfer/my-listings', KEY);
  const { focus, promote } = useFocusParams();
  const promo = usePromotionData();
  // Demandes d'accès au dossier à traiter (déjà vérifiées par l'équipe Wisal)
  const requests = useQuery({ queryKey: ['my-access-requests'], enabled: !!me && me.accountType !== 'buyer', queryFn: () => clientFetch<{ items: { listingId: string; status: string }[] }>('/api/transfer/my-access-requests') });
  const todo = (id?: string) => (requests.data?.items ?? []).filter((r) => r.status === 'prequalified' && (!id || r.listingId === id)).length;
  const hasRequests = (requests.data?.items.length ?? 0) > 0;
  const buyer = me?.accountType === 'buyer';
  const cta = buyer ? (
    <Link href="/transfer" className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink">
      {tx('espace.cessions.bouton_repreneur')}
    </Link>
  ) : (
    <Link href="/transfer/ceder" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-white">
      <Plus size={18} aria-hidden /> {tx('espace.cessions.bouton')}
    </Link>
  );
  const empty = q.data?.items.length === 0;
  return (
    <>
      <PageTitle title={tx('espace.cessions.titre')} subtitle={tx('espace.cessions.sous_titre')} action={empty ? undefined : cta} />
      {hasRequests && (
        <Link href="/espace/cessions/demandes" className="mb-4 flex min-h-11 items-center gap-2 rounded-full border border-line bg-card px-3 py-2 text-sm font-semibold text-ink hover:bg-page">
          <UsersThree size={20} className="text-brand" aria-hidden />
          <span className="flex-1">{tx('espace.demandes.lien')}</span>
          {todo() > 0 && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{tx('espace.demandes.a_traiter', { n: todo() })}</span>}
        </Link>
      )}
      <StaleNotice query={q} />
      {q.isPending ? (
        <MyAdsSkeleton />
      ) : !q.data ? (
        <p role="alert" className="text-sm text-danger">{tx('espace.annonces.erreur_chargement')}</p>
      ) : q.data.items.length === 0 ? (
        <EmptyState title={tx('espace.cessions.vide_titre')} text={buyer ? tx('espace.cessions.vide_texte_repreneur') : tx('espace.cessions.vide_texte')} action={cta} />
      ) : (
        <ul className="grid gap-3">
          {q.data.items.map((l) => (
            <MyAdCard
              key={l.id}
              ad={l}
              highlight={focus === l.id}
              badges={l.status === 'published' && l.expiresAt ? <span className="text-xs text-subtle">{tx('espace.annonces.jusqu_au', { date: formatDate(l.expiresAt) })}</span> : null}
              subtitle={[meta.data?.transactions[l.transaction] ?? null, [l.district, l.city].filter(Boolean).join(', '), l.price !== null ? formatPrice(l.price, 'total') : tx('espace.cessions.prix_masque')].filter(Boolean).join(' · ')}
              meta={
                <>
                  <span className="inline-flex items-center gap-1"><Eye size={14} aria-hidden /> {tx('espace.annonces.vues', { n: l.viewsCount })}</span>
                  <span className="inline-flex items-center gap-1"><ChatCircleText size={14} aria-hidden /> {tx('espace.annonces.contacts', { n: l.contactsCount })}</span>
                </>
              }
              editHref={`/espace/cessions/${l.id}`}
              viewHref={`/transfer/annonce/${l.slug}`}
              canRenew
              pending={act.isPending && act.variables?.id === l.id ? act.variables.action : null}
              onAction={(a) => act.mutate({ id: l.id, action: a })}
              archiveWarning={(() => {
                const until = featuredUntil(l.id, promo.orders);
                return until ? tf('espace.annonces.retrait_a_la_une', 'Elle est « À la une » jusqu’au {date} : une fois retirée, elle n’apparaîtra plus à la une.', { date: formatDate(until) }) : null;
              })()}
            >
              {l.transaction !== 'wanted' && (
                <Link href={`/transfer/dossier/${l.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
                  <FolderOpen size={16} aria-hidden /> {tx('espace.demandes.dossier')}
                </Link>
              )}
              {todo(l.id) > 0 && (
                <Link href={`/espace/cessions/demandes?annonce=${l.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
                  <UsersThree size={16} aria-hidden /> {tx('espace.demandes.a_traiter', { n: todo(l.id) })}
                </Link>
              )}
              {l.status === 'published' && <FeatureListing listingId={l.id} offers={promo.offers} orders={promo.orders} defaultOpen={promote === l.id} />}
            </MyAdCard>
          ))}
        </ul>
      )}
    </>
  );
}
