import { dict } from '@/lib/content/dictionary';
import { SansPhoto } from '@/components/ui/sans-photo';
import type { ListingDetail } from '@/lib/immo/types';
import { MediaGallery } from '@/components/media/media-gallery';

/** Galerie : une grande photo + deux petites sur ordinateur (pastille « +N photos »), défilement sur mobile, plein écran au clic. */
export async function Gallery({ photos, title }: { photos: ListingDetail['photos']; title: string }) {
  const { t: tf } = await dict();
  // Sans photo : bandeau discret (une hauteur fixe) au lieu d'un grand cadre vide en 16:9 (Leboncoin, Airbnb)
  if (!photos.length)
    return (
      <div className="h-36 overflow-hidden rounded-[var(--radius)] sm:h-44" data-testid="gallery-empty">
        <SansPhoto label={tf('site.immo.photo_a_venir', 'Photo à venir')} />
      </div>
    );
  return (
    <MediaGallery
      layout="mosaic"
      label={tf('site.immo.photos_length', 'Photos ({length})', { length: photos.length })}
      photos={photos.map((p, i) => ({ key: p.id, large: p.large, small: p.small, width: p.width, height: p.height, variants: p.variants, alt: tf('site.immo.title_photo_v', '{title} — photo {numero}', { title, numero: i + 1 }) }))}
    />
  );
}
