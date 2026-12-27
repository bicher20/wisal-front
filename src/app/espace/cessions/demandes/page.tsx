'use client';

import { Button, Modal, toast } from '@heroui/react';
import { ArrowLeft, FolderOpen, ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { StaleNotice } from '@/components/stale-notice';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { MyAdsSkeleton, useAdsTexts } from '@/components/account/my-ads';
import { ApiError, clientFetch } from '@/lib/api';
import { ADS_LISTS } from '@/lib/espace/my-ads-texts';
import { formatDate } from '@/lib/format';

export type SellerAccessRequest = {
  id: string;
  listingId: string;
  listingTitle: string;
  listingSlug: string;
  status: 'prequalified' | 'approved' | 'declined';
  /** Accès fermé par le cédant, qu'il peut rouvrir. Absent : API précédente. */
  reopenable?: boolean;
  /** `null` : le repreneur ne partage ni son nom ni son message (`identityShared` faux). */
  message: string | null;
  identityShared?: boolean;
  ndaVersion: string;
  ndaAcceptedAt: string;
  createdAt: string;
  buyer: { firstName: string; lastName: string };
};

const ACCESS_KEY = ['my-access-requests'] as const;
const TONE: Record<string, string> = { prequalified: 'bg-brand-soft text-brand-ink', approved: 'bg-ok-soft text-ok', declined: 'bg-page text-subtle-2' };

const DONE = { approve: 'espace.demandes.accepter_ok', decline: 'espace.demandes.refuser_ok', revoke: 'espace.demandes.fermer_ok', reopen: 'espace.demandes.rouvrir_ok' } as const;
/** Refus dont la raison doit rester à l'écran : fermé par l'équipe, ou annonce retirée (à remettre en ligne d'abord). */
const isLasting = (e: unknown): e is ApiError => e instanceof ApiError && ['CLOSED_BY_TEAM', 'LISTING_ARCHIVED'].includes(e.code);

/**
 * Demandes d'accès au dossier reçues par le cédant (toutes ses cessions, ou une seule avec ?annonce=<id>) :
 * repreneurs déjà vérifiés par l'équipe Wisal (NDA accepté) ; le cédant ouvre le dossier ou décline.
 * Benchmark : BizBuySell / BizQuest (le vendeur approuve chaque acheteur signataire du NDA), Leboncoin (une carte par
 * demande, actions directes, mobile d'abord).
 */
export default function SellerAccessRequests() {
  const { tx, dict } = useAdsTexts();
  const qc = useQueryClient();
  const params = useSearchParams();
  const only = params.get('annonce');
  const q = useQuery({ queryKey: ACCESS_KEY, queryFn: () => clientFetch<{ items: SellerAccessRequest[] }>('/api/transfer/my-access-requests') });
  const decide = useMutation({
    mutationFn: (v: { r: SellerAccessRequest; decision: 'approve' | 'decline' | 'revoke' | 'reopen' }) =>
      clientFetch(`/api/transfer/my-listings/${v.r.listingId}/access-requests/${v.r.id}`, { body: { decision: v.decision } }),
    onSuccess: (_r, v) => {
      toast.success(tx(DONE[v.decision]));
      void qc.invalidateQueries({ queryKey: ACCESS_KEY });
    },
    onError: (e) => {
      if (!isLasting(e)) toast.danger(e instanceof ApiError ? e.message : tx('espace.annonces.erreur_action'));
      // Demande changée ailleurs : la liste affichée n'est plus à jour
      if (e instanceof ApiError && [403, 409].includes(e.status)) void qc.invalidateQueries({ queryKey: ACCESS_KEY });
    },
  });
  const statusLabel = (s: string) => dict.label('espace.demandes.statuts', s, ADS_LISTS['espace.demandes.statuts']!.find((i) => i.value === s)?.label ?? s);

  const all = q.data?.items ?? [];
  const items = only ? all.filter((r) => r.listingId === only) : all;
  // À traiter d'abord, puis les plus récentes
  const sorted = [...items].sort((a, b) => Number(b.status === 'prequalified') - Number(a.status === 'prequalified') || b.createdAt.localeCompare(a.createdAt));
  const filteredTitle = only ? all.find((r) => r.listingId === only)?.listingTitle : null;

  return (
    <>
      <Link href="/espace/cessions" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
        <ArrowLeft size={16} aria-hidden /> {tx('espace.form.retour')}
      </Link>
      <PageTitle title={tx('espace.demandes.titre')} subtitle={tx('espace.demandes.sous_titre')} />
      {only && (
        <p className="mb-4 flex flex-wrap items-center gap-2 text-sm text-subtle">
          {filteredTitle && <span>{tx('espace.demandes.filtre', { titre: filteredTitle })}</span>}
          <Link href="/espace/cessions/demandes" className="font-semibold text-brand-ink hover:underline">
            {tx('espace.demandes.toutes')}
          </Link>
        </p>
      )}
      <StaleNotice query={q} />
      {q.isPending ? (
        <MyAdsSkeleton />
      ) : !q.data ? (
        <p role="alert" className="text-sm text-danger">{tx('espace.annonces.erreur_chargement')}</p>
      ) : sorted.length === 0 ? (
        <EmptyState
          title={tx('espace.demandes.vide_titre')}
          text={tx('espace.demandes.vide_texte')}
          action={
            <Link href="/espace/cessions" className="inline-flex h-11 items-center rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink">
              {tx('espace.cessions.titre')}
            </Link>
          }
        />
      ) : (
        <ul className="grid gap-3">
          {sorted.map((r) => {
            const busy = decide.isPending && decide.variables?.r.id === r.id;
            return (
              <li key={r.id} data-request={r.id} data-status={r.status} className="flex min-w-0 flex-col gap-2 rounded-[var(--radius)] shadow-card bg-card p-3 sm:p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[r.status] ?? ''}`}>{r.reopenable ? tx('espace.demandes.acces_ferme') : statusLabel(r.status)}</span>
                  <span className="text-xs text-subtle">{tx('espace.demandes.recue', { date: formatDate(r.createdAt) })}</span>
                </div>
                <p className="font-semibold text-ink">
                  {r.buyer.firstName} {r.buyer.lastName}
                </p>
                <p className="line-clamp-1 text-sm text-subtle">{r.listingTitle}</p>
                {r.message ? <p className="whitespace-pre-line rounded-lg bg-page p-2 text-sm text-ink">{r.message}</p> : r.identityShared === false && <p className="text-sm text-subtle">{tx('espace.demandes.identite_non_partagee')}</p>}
                <p className="inline-flex items-center gap-1 text-xs text-subtle">
                  <ShieldCheck size={14} className="text-ok" aria-hidden /> {tx('espace.demandes.nda', { date: formatDate(r.ndaAcceptedAt) })}
                </p>
                {isLasting(decide.error) && decide.variables?.r.id === r.id && <p role="alert" className="text-sm text-danger">{decide.error.message}</p>}
                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2 empty:hidden">
                  {r.reopenable && (
                    <Button size="sm" variant="outline" isPending={busy} onPress={() => decide.mutate({ r, decision: 'reopen' })}>
                      {tx('espace.demandes.rouvrir')}
                    </Button>
                  )}
                  {r.status === 'prequalified' && (
                    <>
                      <Button size="sm" isPending={busy && decide.variables?.decision === 'approve'} isDisabled={busy} onPress={() => decide.mutate({ r, decision: 'approve' })} className="flex-1 sm:flex-none">
                        {tx('espace.demandes.accepter')}
                      </Button>
                      <Button size="sm" variant="ghost" className="text-danger" isPending={busy && decide.variables?.decision === 'decline'} isDisabled={busy} onPress={() => decide.mutate({ r, decision: 'decline' })}>
                        {tx('espace.demandes.refuser')}
                      </Button>
                    </>
                  )}
                  {r.status === 'approved' && (
                    <>
                    <Link href={`/transfer/dossier/${r.listingId}`} className="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-brand-ink hover:bg-page">
                      <FolderOpen size={16} aria-hidden /> {tx('espace.demandes.dossier')}
                    </Link>
                    <Modal>
                      <Button size="sm" variant="ghost" className="text-danger">{tx('espace.demandes.fermer')}</Button>
                      <Modal.Backdrop>
                        <Modal.Container>
                          <Modal.Dialog className="sm:max-w-[440px]">
                            {({ close }) => (
                              <>
                                <Modal.Header>
                                  <Modal.Heading>{tx('espace.demandes.fermer_question')}</Modal.Heading>
                                </Modal.Header>
                                <Modal.Body>
                                  <p className="text-sm text-subtle">{tx('espace.demandes.fermer_texte', { nom: `${r.buyer.firstName} ${r.buyer.lastName}`.trim() })}</p>
                                </Modal.Body>
                                <Modal.Footer>
                                  <Button variant="secondary" slot="close">{tx('espace.annonces.annuler')}</Button>
                                  <Button isPending={busy} onPress={() => decide.mutate({ r, decision: 'revoke' }, { onSuccess: close })} className="bg-danger text-white">{tx('espace.demandes.fermer')}</Button>
                                </Modal.Footer>
                              </>
                            )}
                          </Modal.Dialog>
                        </Modal.Container>
                      </Modal.Backdrop>
                    </Modal>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
