import type { Ref } from 'react';
import Image, { getImageProps, type ImageProps } from 'next/image';
import { hasVariants, largestVariant, srcSetOf, type ImageVariant } from '@/lib/media/variants';

export type VariantImageProps = ImageProps & {
  /** Variantes de largeur de l'API (champ `variants`) ; absentes ou vides : next/image habituel, inchangé. */
  variants?: readonly ImageVariant[] | null | undefined;
  /** Balise des variantes seulement (next/image a son propre suivi des images en échec). */
  ref?: Ref<HTMLImageElement> | undefined;
};

/**
 * Image d'annonce ou de la médiathèque (L-IMG-VARIANTES, 22/12/2026).
 * Avec variantes : `<picture>` construit par `getImageProps` de next/image (mêmes attributs : chargement différé,
 * priorité, `fill`, classes, `onError`), `srcset` en largeurs réelles (480, 960, 1600…) et `sizes` de l'appelant, AVIF
 * proposé d'abord, WebP en repli. Les fichiers sont servis tels quels par le stockage (déjà redimensionnés) : ni calcul
 * ni cache disque de l'optimiseur Next pour ces images.
 * Sans variantes (photo antérieure, autres rubriques) : `<Image>` de next/image, exactement comme avant.
 */
export function VariantImage({ variants, ref, ...props }: VariantImageProps) {
  const largest = largestVariant(variants);
  // eslint-disable-next-line jsx-a11y/alt-text -- alt transmis par l'appelant
  if (!hasVariants(variants) || !largest) return <Image {...props} />;
  const sizes = props.sizes ?? (props.fill ? '100vw' : undefined);
  const { props: img } = getImageProps({ ...props, src: largest.url, unoptimized: true });
  const avif = srcSetOf(variants, 'image/avif');
  return (
    <picture>
      {avif && <source type="image/avif" srcSet={avif} sizes={sizes} />}
      {/* eslint-disable-next-line jsx-a11y/alt-text -- attributs produits par getImageProps (next/image), alt inclus */}
      <img ref={ref} {...img} srcSet={srcSetOf(variants, 'image/webp')} sizes={sizes} />
    </picture>
  );
}
