import { dict } from '@/lib/content/dictionary';
import type { ProductDetail } from '@/lib/equip/types';
import { MediaGallery } from '@/components/media/media-gallery';

/** Galerie produit (Équipement, Fournitures) : grande photo + vignettes, défilement au doigt sur mobile, plein écran au clic. */
export async function ProductGallery({ photos, name }: { photos: ProductDetail['photos']; name: string }) {
  const { t: tf } = await dict();
  if (!photos.length) return <div className="flex aspect-[4/3] items-center justify-center rounded-[var(--radius)] bg-page text-subtle-2">{tf('site.equipement.photos_a_venir', 'Photos à venir')}</div>;
  return (
    <MediaGallery
      layout="product"
      fit="contain"
      className="min-w-0"
      label={tf('site.equipement.photos', 'Photos')}
      photos={photos.map((p, i) => ({ key: p.id, large: p.large, small: p.small, alt: tf('site.equipement.name_photo_v', '{name} — photo {numero}', { name, numero: i + 1 }) }))}
    />
  );
}
