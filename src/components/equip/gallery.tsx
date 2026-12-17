'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { ProductDetail } from '@/lib/equip/types';

/** Galerie produit : grande photo + vignettes cliquables ; défilement au doigt sur mobile. */
export function ProductGallery({ photos, name }: { photos: ProductDetail['photos']; name: string }) {
  const [active, setActive] = useState(0);
  if (!photos.length) return <div className="flex aspect-[4/3] items-center justify-center rounded-[var(--radius)] bg-page text-subtle-2">Photos à venir</div>;
  const current = photos[Math.min(active, photos.length - 1)]!;
  return (
    <div>
      <div className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 sm:hidden" aria-label="Photos">
        {photos.map((p, i) => (
          <div key={p.id} className="relative aspect-[4/3] w-[88%] shrink-0 snap-center overflow-hidden rounded-[var(--radius)] bg-page">
            <Image src={p.large} alt={`${name} — photo ${i + 1}`} fill sizes="88vw" className="object-contain" priority={i === 0} />
          </div>
        ))}
      </div>
      <div className="hidden sm:block">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius)] border border-line bg-card">
          <Image src={current.large} alt={`${name} — photo ${active + 1}`} fill sizes="(min-width: 1200px) 640px, 55vw" className="object-contain" priority />
        </div>
        {photos.length > 1 && (
          <div className="mt-2 flex gap-2" role="tablist" aria-label="Choisir une photo">
            {photos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`Photo ${i + 1}`}
                onClick={() => setActive(i)}
                className={`relative size-16 overflow-hidden rounded-lg border-2 bg-page ${i === active ? 'border-brand' : 'border-transparent hover:border-line-strong'}`}
              >
                <Image src={p.small} alt="" fill sizes="64px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
