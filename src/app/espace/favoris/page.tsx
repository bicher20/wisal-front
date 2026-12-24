'use client';

import { StaleNotice } from '@/components/stale-notice';
import { useDictionary } from '@/lib/content/use-dictionary';
import { toast } from '@heroui/react';
import { HeartBreak, MapPin } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { ListingCard } from '@/components/immo/listing-card';
import { Unavailable } from '@/components/unavailable';
import { accountOf } from '@/lib/account-data';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import type { ListingCard as Card } from '@/lib/immo/types';

type Fav = Card & { available: boolean };
const QK = ['favorites'];

/**
 * Favoris (parcours-10) : chaque carte se retire de la liste (benchmark Leboncoin, Avito, Airbnb : cœur ou « Retirer »
 * sur la carte). Une annonce retirée par son auteur reste listée « plus disponible », sans lien mort, et se retire aussi.
 */
export default function Favorites() {
  const { t: tf } = useDictionary();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: QK, queryFn: () => clientFetch<{ items: Fav[] }>('/api/favorites') });
  const remove = useMutation({
    mutationFn: (id: string) => clientFetch(`/api/immo/listings/${id}/favorite`, { method: 'DELETE' }),
    onMutate: (id) => {
      const prev = qc.getQueryData<{ items: Fav[] }>(QK);
      if (prev) qc.setQueryData(QK, { items: prev.items.filter((f) => f.id !== id) });
      return { prev, account: accountOf(qc) };
    },
    onSuccess: () => toast.success(tf('espace.favoris.retire_de_vos_favoris', 'Retiré de vos favoris')),
    onError: (e, _id, ctx) => {
      // Session finie ou autre compte entre-temps : la liste du compte précédent ne revient pas
      if (ctx?.prev && ctx.account === accountOf(qc)) qc.setQueryData(QK, ctx.prev);
      toast.danger(errorMessage(e));
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: QK }),
  });
  const removeButton = (l: Fav) => (
    <button type="button" onClick={() => remove.mutate(l.id)} aria-label={tf('espace.favoris.retirer_titre', 'Retirer « {titre} » des favoris', { titre: l.title })} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-sm font-semibold text-ink hover:bg-page">
      <HeartBreak size={18} aria-hidden />
      {tf('espace.favoris.retirer', 'Retirer')}
    </button>
  );
  return (
    <>
      <PageTitle title={tf('espace.favoris.favoris', 'Favoris')} subtitle={tf('espace.favoris.les_annonces_que_vous_avez_sauvegardees', 'Les annonces que vous avez sauvegardées.')} />
      <StaleNotice query={q} />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : !q.data ? (
        <Unavailable onRetry={() => void q.refetch()} />
      ) : q.data.items.length ? (
        <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2" data-testid="favoris">
          {q.data.items.map((l) =>
            l.available ? (
              <li key={l.id} className="grid gap-2">
                <ListingCard listing={l} headingLevel={2} />
                <div className="flex justify-end">{removeButton(l)}</div>
              </li>
            ) : (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-subtle">{tf('espace.favoris.annonce_plus_disponible', 'Annonce plus disponible')}</p>
                  <h2 className="mt-1 font-semibold text-brand-ink">{l.title}</h2>
                  <p className="mt-0.5 flex items-center gap-1 text-sm text-subtle">
                    <MapPin size={16} aria-hidden />
                    {l.district ? `${l.district}, ` : ''}
                    {l.city}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/immo?city=${encodeURIComponent(l.city)}`} className="inline-flex h-10 items-center rounded-xl px-3 text-sm font-semibold text-brand-ink hover:bg-page">
                    {tf('espace.favoris.annonces_similaires', 'Annonces similaires')}
                  </Link>
                  {removeButton(l)}
                </div>
              </li>
            ),
          )}
        </ul>
      ) : (
        <EmptyState title={tf('espace.favoris.aucun_favori', 'Aucun favori')} text={tf('espace.favoris.touchez_sauvegarder_sur_une_annonce_pour', 'Touchez « Sauvegarder » sur une annonce pour la retrouver ici.')} action={<Link href="/immo" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.favoris.voir_les_annonces', 'Voir les annonces')}</Link>} />
      )}
    </>
  );
}
