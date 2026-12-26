/**
 * Logique pure de la galerie photo (lot L5) : quelles photos afficher dans la mosaïque ordinateur, combien sont
 * masquées derrière la pastille « +N photos », diapositives de la lightbox. Aucune dépendance React : testée seule.
 */

import { largestVariant, type ImageVariant } from './variants';

/** Photo prête à afficher : URL grande et petite, texte alternatif déjà traduit. */
export type GalleryPhoto = {
  /** Clé stable (identifiant de la photo, ou son URL à défaut). */
  key: string;
  large: string;
  small: string;
  alt: string;
  /** Légende écrite par le professionnel, affichée sous la photo (mise en page `grid`). */
  caption?: string | undefined;
  width?: number | undefined;
  height?: number | undefined;
  /** Variantes de largeur de l'API (22/12/2026) : srcset des vignettes, plus grande variante en plein écran. */
  variants?: readonly ImageVariant[] | undefined;
};

/** Nombre de photos visibles dans la mosaïque ordinateur (une grande + deux petites). */
export const MOSAIC_MAX = 3;

/** Place d'une photo dans la mosaïque ordinateur. */
export type MosaicTile = 'seule' | 'grande' | 'cote' | 'haut' | 'bas' | 'masquee';

/**
 * Place de la photo `index` dans la mosaïque ordinateur, selon le nombre total de photos :
 * 1 photo → pleine largeur ; 2 → grande + une sur toute la hauteur ; 3 et plus → grande + haut + bas, le reste masqué.
 */
export function mosaicTile(index: number, total: number): MosaicTile {
  if (index < 0 || index >= total) return 'masquee';
  if (total === 1) return 'seule';
  if (index === 0) return 'grande';
  if (total === 2) return 'cote';
  if (index === 1) return 'haut';
  if (index === 2) return 'bas';
  return 'masquee';
}

/** Nombre de photos non visibles dans la mosaïque ordinateur (texte de la pastille « +N photos »). */
export function hiddenCount(total: number, shown = MOSAIC_MAX): number {
  return Math.max(0, total - shown);
}

/** La pastille « +N photos » se place sur la dernière vignette visible, s'il reste des photos masquées. */
export function showsMoreBadge(index: number, total: number, shown = MOSAIC_MAX): boolean {
  return hiddenCount(total, shown) > 0 && index === shown - 1;
}

/** Index valide (0 à total − 1) ; −1 si la galerie est vide. */
export function clampIndex(index: number, total: number): number {
  if (total <= 0) return -1;
  if (!Number.isFinite(index)) return 0;
  return Math.min(Math.max(Math.trunc(index), 0), total - 1);
}

/** Index voisin pour la navigation au clavier dans les vignettes (boucle aux extrémités). */
export function stepIndex(index: number, step: number, total: number): number {
  if (total <= 0) return -1;
  return (((clampIndex(index, total) + step) % total) + total) % total;
}

/** Diapositive de la lightbox (format attendu par yet-another-react-lightbox). */
export type GallerySlide = { src: string; alt: string; thumbnail: string; width?: number; height?: number };

/**
 * Photos → diapositives de la lightbox (grande image, vignette, texte alternatif, dimensions si connues).
 * Avec variantes : la plus grande variante WebP (plein écran et zoom), sa largeur et la hauteur proportionnelle.
 */
export function toSlides(photos: readonly GalleryPhoto[]): GallerySlide[] {
  return photos.map((p) => {
    const big = largestVariant(p.variants);
    const width = big?.w ?? p.width;
    const height = big && p.width && p.height ? Math.round((big.w * p.height) / p.width) : p.height;
    return {
      src: big?.url ?? p.large,
      alt: p.alt,
      thumbnail: p.small,
      ...(width && height ? { width, height } : {}),
    };
  });
}
