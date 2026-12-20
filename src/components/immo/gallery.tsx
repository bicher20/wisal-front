import { dict } from '@/lib/content/dictionary';
import { ImageSquare } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import type { ListingDetail } from '@/lib/immo/types';

/** Galerie : une grande photo + deux petites sur ordinateur, défilement horizontal sur mobile. */
export async function Gallery({ photos, title }: { photos: ListingDetail['photos']; title: string }) {
  const { t: tf } = await dict();
  // Sans photo : bandeau discret (une hauteur fixe) au lieu d'un grand cadre vide en 16:9 (Leboncoin, Airbnb)
  if (!photos.length)
    return (
      <div className="flex h-28 items-center justify-center gap-2 rounded-[var(--radius)] border border-dashed border-line bg-card text-sm text-subtle sm:h-36" data-testid="gallery-empty">
        <ImageSquare size={22} aria-hidden />
        {tf('site.immo.photos_a_venir', 'Photos à venir')}
      </div>
    );
  const [first, ...rest] = photos;
  return (
    <>
      <div role="region" tabIndex={0} className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 focus-visible:outline-offset-[-2px] sm:hidden" aria-label={tf('site.immo.photos_length_faire_defiler', 'Photos ({length}), faire défiler horizontalement', { length: photos.length })}>
        {photos.map((p, i) => (
          <div key={p.id} className="relative aspect-[4/3] w-[88%] shrink-0 snap-center overflow-hidden rounded-[var(--radius)] bg-page">
            <Image src={p.large} alt={tf('site.immo.title_photo_v', '{title} — photo {numero}', { title, numero: i + 1 })} fill sizes="88vw" className="object-cover" priority={i === 0} />
          </div>
        ))}
      </div>
      <div className="hidden h-[440px] gap-2 sm:grid sm:grid-cols-[2fr_1fr] sm:grid-rows-2">
        <div className="relative row-span-2 overflow-hidden rounded-l-[var(--radius)] bg-page">
          <Image src={first!.large} alt={tf('site.immo.title_photo_1', '{title} — photo 1', { title })} fill sizes="(min-width: 1200px) 760px, 66vw" className="object-cover" priority />
        </div>
        {rest.slice(0, 2).map((p, i) => (
          <div key={p.id} className={`relative overflow-hidden bg-page ${i === 0 ? 'rounded-tr-[var(--radius)]' : 'rounded-br-[var(--radius)]'}`}>
            <Image src={p.large} alt={tf('site.immo.title_photo_v', '{title} — photo {numero}', { title, numero: i + 2 })} fill sizes="380px" className="object-cover" />
            {i === 1 && photos.length > 3 && <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-ink">+{photos.length - 3}{' ' + tf('site.immo.photos', 'photos')}</span>}
          </div>
        ))}
      </div>
    </>
  );
}
