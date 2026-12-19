'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { ListingCard } from '@/components/immo/listing-card';
import { clientFetch } from '@/lib/api';
import type { ListingCard as Card } from '@/lib/immo/types';

export default function Favorites() {
  const { t: tf } = useDictionary();
  const q = useQuery({ queryKey: ['favorites'], queryFn: () => clientFetch<{ items: (Card & { available: boolean })[] }>('/api/favorites') });
  return (
    <>
      <PageTitle title={tf('espace.favoris.favoris', 'Favoris')} subtitle={tf('espace.favoris.les_annonces_que_vous_avez_sauvegardees', 'Les annonces que vous avez sauvegardées.')} />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : q.data?.items.length ? (
        <div className="grid gap-3">
          {q.data.items.map((l) => (
            <div key={l.id} className={l.available ? '' : 'opacity-60'}>
              {!l.available && <p className="mb-1 text-xs font-semibold text-subtle">{tf('espace.favoris.annonce_plus_disponible', 'Annonce plus disponible')}</p>}
              <ListingCard listing={l} headingLevel={2} />
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title={tf('espace.favoris.aucun_favori', 'Aucun favori')} text={tf('espace.favoris.touchez_sauvegarder_sur_une_annonce_pour', 'Touchez « Sauvegarder » sur une annonce pour la retrouver ici.')} action={<Link href="/immo" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.favoris.voir_les_annonces', 'Voir les annonces')}</Link>} />
      )}
    </>
  );
}
