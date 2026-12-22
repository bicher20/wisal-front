'use client';
import { dictRecord } from '@/lib/content/current';

import { useDictionary } from '@/lib/content/use-dictionary';
import { CheckCircle, MapPin } from '@phosphor-icons/react/dist/ssr';
import { VariantImage } from '@/components/ui/variant-image';
import Link from 'next/link';
import { useState } from 'react';
import { formatPrice } from '@/lib/format';
import type { ListingCard as Card } from '@/lib/immo/types';
import { ExampleBadge } from '@/components/ui/example-badge';
import { FavoriteButton } from './contact-panel';

// @dictionnaire option.transaction_courte
const TX: Record<string, string> = dictRecord('option.transaction_courte', { rent: 'Location', sale: 'Vente', lease_transfer: 'Cession de bail', part_time: 'Temps partiel' });

/** Largeur affichée de la photo d'une carte : vignette de 112 px sur mobile (carte en ligne), grande photo au-delà. */
const CARD_SIZES = '(min-width: 1024px) 400px, (min-width: 640px) 50vw, 112px';

/** Emplacement de photo neutre (photo absente ou supprimée) : illustration du site, pas une image cassée. */
function NoPhoto({ label }: { label: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-end bg-[url('/illustrations/local.svg')] bg-cover bg-center pb-3">
      <span className="rounded-full bg-card/90 px-3 py-1 text-xs font-semibold text-subtle">{label}</span>
    </div>
  );
}

/**
 * Carte d'annonce (refonte 20/12/2026, maquette piste A) : grande photo aux coins arrondis, badges en pastilles et favori
 * rond sur la photo, catégorie en petites capitales sarcelle, titre en marine, lieu puis prix.
 * `variant="spotlight"` (emprunt piste B, encart « À la une ») : photo pleine hauteur, texte sur une carte blanche posée dessus.
 */
export function ListingCard({ listing, priority = false, headingLevel = 3, variant = 'photo', sizes, tall = false }: { listing: Card; priority?: boolean; headingLevel?: 2 | 3; variant?: 'photo' | 'spotlight'; sizes?: string; tall?: boolean }) {
  const { t: tf } = useDictionary();
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  // parcours-20 : photo supprimée entre-temps (page en cache) → emplacement neutre au lieu d'une image cassée
  const [broken, setBroken] = useState(false);
  const kind = [TX[listing.transaction] ?? listing.transaction, listing.surfaceM2 ? `${listing.surfaceM2} m²` : null].filter(Boolean).join(' · ');
  const place = `${listing.district ? `${listing.district}, ` : ''}${listing.city}`;
  const photo = listing.photo && !broken ? (
    <VariantImage src={listing.photo} variants={listing.photoVariants} alt="" fill sizes={sizes ?? (variant === 'spotlight' ? '(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw' : CARD_SIZES)} className="object-cover transition-transform duration-300 group-hover:scale-[1.02]" priority={priority} onError={() => setBroken(true)} />
  ) : (
    <NoPhoto label={tf('site.immo.photo_a_venir', 'Photo à venir')} />
  );
  const badges = (
    <div className="absolute left-3 top-3 flex max-w-[calc(100%-4.5rem)] flex-wrap gap-1.5">
      {listing.verified && (
        <span className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-ok shadow-card">
          <CheckCircle size={14} weight="bold" aria-hidden />
          {tf('site.immo.verifie', 'Vérifié')}</span>
      )}
      {listing.featured && <span className="rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-brand-ink shadow-card">{tf('site.immo.a_la_une', 'À la une')}</span>}
      <ExampleBadge show={listing.isExample} />
    </div>
  );
  const title = (
    <Heading className="line-clamp-2 font-display text-base font-semibold leading-snug text-brand-ink sm:text-lg">
      <Link href={`/immo/annonce/${listing.slug}`} className="after:absolute after:inset-0 after:rounded-[inherit] after:content-[''] focus-visible:outline-none">
        {listing.title}
      </Link>
    </Heading>
  );
  if (variant === 'spotlight')
    return (
      <article className={`group relative overflow-hidden rounded-[1.75rem] ${tall ? 'aspect-[4/3] sm:aspect-[4/5]' : 'aspect-[4/3]'} bg-page shadow-card focus-within:ring-2 focus-within:ring-brand`}>
        {photo}
        {badges}
        <div className="absolute inset-x-3 bottom-3 flex flex-col gap-1 rounded-[1.25rem] bg-card/95 p-4 pe-16">
          <div className="absolute end-3 top-3"><FavoriteButton listingId={listing.id} slug={listing.slug} round /></div>
          <span className="text-[0.8125rem] font-semibold text-brand">{[TX[listing.transaction] ?? listing.transaction, listing.city].filter(Boolean).join(' · ')}</span>
          {title}
          <p className="font-semibold text-ink">{formatPrice(listing.price, listing.priceUnit)}</p>
        </div>
      </article>
    );
  // Mobile (< 640 px) : carte compacte en ligne (vignette 112 px + texte), comme les applications d'annonces ;
  // à partir de 640 px : grande photo au-dessus du texte. Favori en bas à droite de la photo (le coin haut droit reste libre).
  return (
    <article className="group relative flex gap-3.5 rounded-[1.25rem] focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-4 focus-within:ring-offset-card sm:flex-col sm:rounded-[1.5rem]">
      <div className="relative size-28 shrink-0 overflow-hidden rounded-[1.125rem] bg-page sm:aspect-[4/3] sm:size-auto sm:w-full sm:rounded-[1.5rem]">
        {photo}
        <div className="hidden sm:block">{badges}</div>
        <div className="absolute bottom-1.5 end-1.5 sm:bottom-3 sm:end-3"><FavoriteButton listingId={listing.id} slug={listing.slug} round /></div>
        {listing.photosCount > 1 && <span className="absolute bottom-3 start-3 hidden rounded-full bg-card/90 px-2.5 py-0.5 text-xs font-semibold text-ink sm:inline">{listing.photosCount}{' ' + tf('site.immo.photos', 'photos')}</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-0.5 sm:gap-1 sm:px-1 sm:py-0">
        <span className="text-xs font-semibold uppercase tracking-[0.06em] text-brand sm:text-[0.8125rem]">{kind}</span>
        {title}
        <p className="flex items-center gap-1 text-sm text-subtle sm:text-[0.9375rem]">
          <MapPin size={16} aria-hidden className="shrink-0" />
          <span className="truncate">{place}</span>
        </p>
        <p className="mt-auto pt-1 font-semibold text-ink sm:text-lg">{formatPrice(listing.price, listing.priceUnit)}</p>
        {(listing.verified || listing.featured || listing.isExample) && (
          <div className="mt-1 flex flex-wrap gap-1.5 sm:hidden">
            {listing.verified && <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok"><CheckCircle size={13} weight="bold" aria-hidden />{tf('site.immo.verifie', 'Vérifié')}</span>}
            {listing.featured && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-ink">{tf('site.immo.a_la_une', 'À la une')}</span>}
            <ExampleBadge show={listing.isExample} />
          </div>
        )}
      </div>
    </article>
  );
}
