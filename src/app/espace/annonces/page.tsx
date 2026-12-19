'use client';

import { Button, toast } from '@heroui/react';
import { ChatCircleText, Eye, Plus } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { FeatureListing, usePromotionData } from '@/components/promotions/feature-listing';
import { RenewBanner } from '@/components/account/renew-banner';
import { ApiError, clientFetch } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import type { MyListing } from '@/lib/publish/api';
import { STATUS as STATUS_DEFAULT } from '@/lib/publish/form';
import { useDictionary } from '@/lib/content/use-dictionary';

export default function MyListings() {
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const STATUS = Object.fromEntries(Object.entries(STATUS_DEFAULT).map(([k, v]) => [k, { ...v, label: dictionary.label('statut.annonce', k, v.label), hint: dictionary.description('statut.annonce', k, v.hint) }]));
  const qc = useQueryClient();
  const [confirmArchive, setConfirmArchive] = useState<string | null>(null);
  const q = useQuery({ queryKey: ['my-listings'], queryFn: () => clientFetch<{ items: MyListing[] }>('/api/immo/my-listings') });
  const promo = usePromotionData();
  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'renew' | 'archive' }) => clientFetch(`/api/immo/my-listings/${id}/${action}`, { method: 'POST' }),
    onSuccess: (_r, v) => {
      setConfirmArchive(null);
      toast.success(v.action === 'renew' ? 'Annonce prolongée de 60 jours.' : 'Annonce archivée : elle n’est plus visible sur le site.');
      void qc.invalidateQueries({ queryKey: ['my-listings'] });
    },
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : 'Action impossible.'),
  });
  const action = (
    <Link href="/immo/publier" className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white">
      <Plus size={18} aria-hidden /> Publier une annonce
    </Link>
  );
  return (
    <>
      <PageTitle title="Mes annonces" subtitle="Brouillons, annonces en vérification, en ligne ou expirées." action={action} />
      <RenewBanner />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : q.isError ? (
        <p role="alert" className="text-sm text-danger">Impossible de charger vos annonces. Réessayez dans un instant.</p>
      ) : q.data.items.length === 0 ? (
        <EmptyState title="Aucune annonce" text="Publiez gratuitement votre local, plateau médical ou cabinet : l’équipe Wisal le vérifie puis le met en ligne pour 60 jours." action={action} />
      ) : (
        <ul className="grid gap-3">
          {q.data.items.map((l) => {
            const st = STATUS[l.status] ?? { label: l.status, tone: 'bg-page text-subtle', hint: '' };
            const editable = l.status !== 'archived';
            const canView = ['published', 'pending_review', 'draft', 'rejected', 'expired'].includes(l.status);
            return (
              <li key={l.id} className="flex flex-col gap-4 rounded-[var(--radius)] border border-line bg-card p-3 sm:flex-row">
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-page sm:w-40">
                  {l.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- vignette déjà optimisée par l'API
                    <img src={l.photo} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-xs text-subtle-2">Pas de photo</span>
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.tone}`}>{st.label}</span>
                    {l.status === 'published' && l.expiresAt && <span className="text-xs text-subtle">jusqu’au {formatDate(l.expiresAt)}</span>}
                  </div>
                  <p className="truncate font-semibold text-ink">{l.title}</p>
                  <p className="text-sm text-subtle">
                    {[l.district, l.city].filter(Boolean).join(', ')} · {formatPrice(l.price, l.priceUnit)}
                    {l.surfaceM2 ? ` · ${l.surfaceM2} m²` : ''}
                  </p>
                  {l.status === 'rejected' && l.rejectionReason && <p className="rounded-lg bg-danger/5 p-2 text-sm text-ink">Motif : {l.rejectionReason}</p>}
                  {['draft', 'pending_review', 'expired'].includes(l.status) && <p className="text-xs text-subtle">{st.hint}</p>}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                    <p className="flex items-center gap-3 text-xs text-subtle">
                      <span className="inline-flex items-center gap-1"><Eye size={14} aria-hidden /> {l.viewsCount} vue{l.viewsCount > 1 ? 's' : ''}</span>
                      <span className="inline-flex items-center gap-1"><ChatCircleText size={14} aria-hidden /> {l.contactsCount} contact{l.contactsCount > 1 ? 's' : ''}</span>
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {editable && (
                        <Link href={`/immo/publier?annonce=${l.slug}`} className="inline-flex h-9 items-center rounded-lg border border-line px-3 text-sm font-semibold text-ink hover:bg-page">
                          {l.status === 'draft' ? 'Terminer' : l.status === 'rejected' ? 'Corriger' : 'Modifier'}
                        </Link>
                      )}
                      {canView && (
                        <Link href={`/immo/annonce/${l.slug}`} className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold text-brand-ink hover:bg-page">
                          {l.status === 'published' ? 'Voir' : 'Aperçu'}
                        </Link>
                      )}
                      {['published', 'expired'].includes(l.status) && (
                        <Button size="sm" variant="ghost" isPending={act.isPending && act.variables?.id === l.id && act.variables.action === 'renew'} onPress={() => act.mutate({ id: l.id, action: 'renew' })}>
                          Prolonger
                        </Button>
                      )}
                      {l.status !== 'archived' &&
                        (confirmArchive === l.id ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-danger/5 pl-2 text-sm text-ink">
                            Retirer définitivement ?
                            <Button size="sm" variant="danger-soft" isPending={act.isPending && act.variables?.id === l.id} onPress={() => act.mutate({ id: l.id, action: 'archive' })}>
                              Archiver
                            </Button>
                            <Button size="sm" variant="ghost" onPress={() => setConfirmArchive(null)}>
                              Annuler
                            </Button>
                          </span>
                        ) : (
                          <Button size="sm" variant="ghost" className="text-subtle" onPress={() => setConfirmArchive(l.id)}>
                            Archiver
                          </Button>
                        ))}
                    </div>
                  </div>
                  {l.status === 'published' && <FeatureListing listingId={l.id} offers={promo.offers} orders={promo.orders} />}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
