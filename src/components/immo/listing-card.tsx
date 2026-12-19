'use client';
import { dictRecord } from '@/lib/content/current';

import { useDictionary } from '@/lib/content/use-dictionary';
import { CheckCircle, MapPin } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { formatPrice } from '@/lib/format';
import type { ListingCard as Card } from '@/lib/immo/types';
import { ExampleBadge } from '@/components/ui/example-badge';

// @dictionnaire option.transaction_courte
const TX: Record<string, string> = dictRecord('option.transaction_courte', { rent: 'Location', sale: 'Vente', lease_transfer: 'Cession de bail', part_time: 'Temps partiel' });

/** Carte d'annonce horizontale (ordinateur) qui passe en vertical sur mobile. */
export function ListingCard({ listing, priority = false, headingLevel = 3 }: { listing: Card; priority?: boolean; headingLevel?: 2 | 3 }) {
  const { t: tf } = useDictionary();
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  // parcours-20 : photo supprimée entre-temps (page en cache) → emplacement neutre au lieu d'une image cassée
  const [broken, setBroken] = useState(false);
  return (
    <article className="group relative flex flex-col gap-4 rounded-[var(--radius)] border border-line bg-card p-3 shadow-card transition-colors hover:border-line-strong sm:flex-row">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-[calc(var(--radius)-4px)] bg-page sm:w-56">
        {listing.photo && !broken ? (
          <Image src={listing.photo} alt="" fill sizes="(min-width: 640px) 224px, 100vw" className="object-cover" priority={priority} onError={() => setBroken(true)} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-subtle-2">{tf('site.immo.photo_a_venir', 'Photo à venir')}</div>
        )}
        {listing.photosCount > 1 && <span className="absolute bottom-2 right-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-ink">{listing.photosCount}{' ' + tf('site.immo.photos', 'photos')}</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 py-1 sm:pr-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-brand-ink">{TX[listing.transaction] ?? listing.transaction}</span>
          {listing.featured && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-ink">{tf('site.immo.a_la_une', 'À la une')}</span>}
          {listing.verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">
              <CheckCircle size={14} weight="bold" aria-hidden />
              {tf('site.immo.verifie', 'Vérifié')}</span>
          )}
        </div>
        <ExampleBadge show={listing.isExample} className="self-start" />
        <Heading className="text-lg font-semibold leading-snug text-ink" style={{ fontFamily: 'var(--font-sans)', letterSpacing: 0 }}>
          <Link href={`/immo/annonce/${listing.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {listing.title}
          </Link>
        </Heading>
        <p className="flex items-center gap-1 text-sm text-subtle">
          <MapPin size={16} aria-hidden />
          {listing.district ? `${listing.district}, ` : ''}
          {listing.city}
        </p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2">
          <p className="font-display text-xl font-bold text-ink">{formatPrice(listing.price, listing.priceUnit)}</p>
          {listing.surfaceM2 && <p className="text-sm text-subtle">{listing.surfaceM2} m²</p>}
        </div>
      </div>
    </article>
  );
}
