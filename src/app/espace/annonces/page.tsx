'use client';

import { StaleNotice } from '@/components/stale-notice';
import { useDictionary } from '@/lib/content/use-dictionary';
import { ChatCircleText, Eye, Plus } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { MyAdCard, MyAdsSkeleton, useAdActions, useAdsTexts, useFocusParams, type MyAd } from '@/components/account/my-ads';
import { FeatureListing, featuredUntil, usePromotionData } from '@/components/promotions/feature-listing';
import { RenewBanner } from '@/components/account/renew-banner';
import { clientFetch } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import type { MyListing } from '@/lib/publish/api';

const KEY = ['my-listings'] as const;

export default function MyListings() {
  const { t: tf } = useDictionary();
  const { tx } = useAdsTexts();
  const q = useQuery({ queryKey: KEY, queryFn: () => clientFetch<{ items: (MyListing & MyAd)[] }>('/api/immo/my-listings') });
  const promo = usePromotionData();
  const act = useAdActions('/api/immo/my-listings', KEY);
  const { focus, promote } = useFocusParams();
  const action = (
    <Link href="/immo/publier" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-white">
      <Plus size={18} aria-hidden />{' ' + tf('espace.annonces.publier_un_local', 'Publier un local ou un cabinet')}</Link>
  );
  return (
    <>
      <PageTitle title={tf('espace.annonces.titre_page', 'Mes annonces immobilières')} subtitle={tf('espace.annonces.brouillons_annonces_en_verification_en', 'Brouillons, annonces en vérification, en ligne ou expirées.')} action={action} />
      <RenewBanner />
      <StaleNotice query={q} />
      {q.isPending ? (
        <MyAdsSkeleton />
      ) : !q.data ? (
        <p role="alert" className="text-sm text-danger">{tx('espace.annonces.erreur_chargement')}</p>
      ) : q.data.items.length === 0 ? (
        <EmptyState title={tf('espace.annonces.aucune_annonce', 'Aucune annonce')} text={tf('espace.annonces.publiez_gratuitement_votre_local_plateau', 'Publiez gratuitement votre local, plateau médical ou cabinet : l’équipe Wisal le vérifie puis le met en ligne pour 60 jours.')} action={action} />
      ) : (
        <ul className="grid gap-3">
          {q.data.items.map((l) => (
            <MyAdCard
              key={l.id}
              ad={l}
              highlight={focus === l.id}
              badges={l.status === 'published' && l.expiresAt ? <span className="text-sm text-subtle">{tf('espace.annonces.jusqu_au_2', 'jusqu’au') + ' '}{formatDate(l.expiresAt)}</span> : null}
              subtitle={
                <>
                  {[l.district, l.city].filter(Boolean).join(', ')} · {formatPrice(l.price, l.priceUnit)}
                  {l.surfaceM2 ? ` · ${l.surfaceM2} m²` : ''}
                </>
              }
              meta={
                <>
                  <span className="inline-flex items-center gap-1"><Eye size={14} aria-hidden /> {l.viewsCount}{' '}{l.viewsCount > 1 ? tf('espace.annonces.vue_pluriel', 'vues') : tf('espace.annonces.vue', 'vue')}</span>
                  <span className="inline-flex items-center gap-1"><ChatCircleText size={14} aria-hidden /> {l.contactsCount}{' '}{l.contactsCount > 1 ? tf('espace.annonces.contact_pluriel', 'contacts') : tf('espace.annonces.contact', 'contact')}</span>
                </>
              }
              editHref={`/immo/publier?annonce=${l.slug}`}
              viewHref={`/immo/annonce/${l.slug}`}
              canRenew
              pending={act.isPending && act.variables?.id === l.id ? act.variables.action : null}
              onAction={(a) => act.mutate({ id: l.id, action: a })}
              archiveWarning={(() => {
                const until = featuredUntil(l.id, promo.orders);
                return until ? tf('espace.annonces.retrait_a_la_une', 'Elle est « À la une » jusqu’au {date} : une fois retirée, elle n’apparaîtra plus à la une.', { date: formatDate(until) }) : null;
              })()}
            >
              {l.status === 'published' && <FeatureListing listingId={l.id} offers={promo.offers} orders={promo.orders} defaultOpen={promote === l.id} />}
            </MyAdCard>
          ))}
        </ul>
      )}
    </>
  );
}
