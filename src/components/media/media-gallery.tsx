import { dict } from '@/lib/content/dictionary';
import type { GalleryPhoto } from '@/lib/media/gallery';
import { GalleryView, type GalleryLayout } from './gallery-view';
import type { GalleryLabels } from './labels';

export type { GalleryLayout } from './gallery-view';
export type { GalleryPhoto } from '@/lib/media/gallery';

/**
 * Galerie photo unifiée (lot L5) : vignettes en next/image rendues par le serveur, plein écran chargé à la demande.
 * Toutes les photos sont accessibles à la souris, au clavier et au toucher ; Échap ferme et rend le focus à la vignette.
 *
 * Mises en page (apparence des fiches conservée) :
 *  - `mosaic` : une grande + deux petites sur ordinateur, défilement sur mobile, pastille « +N photos » cliquable (Immobilier) ;
 *  - `product` : grande photo + vignettes sur ordinateur, défilement sur mobile (Équipement, Fournitures) ;
 *  - `grid` : photos en grand avec leur légende (profils pros Design et Build) ;
 *  - `strip` : bande horizontale (Laboratoires) ;
 *  - `hero` : une photo en tête, pastille « N photos » (Cession).
 * L'état vide reste à la charge de la fiche (texte propre à chaque rubrique) : rien n'est rendu sans photo.
 */
export async function MediaGallery({ photos, label, layout, fit = 'cover', className }: { photos: GalleryPhoto[]; label: string; layout: GalleryLayout; fit?: 'cover' | 'contain'; className?: string }) {
  if (!photos.length) return null;
  const { t: tf } = await dict();
  const labels: GalleryLabels = {
    enlarge: tf('site.galerie.agrandir', 'Agrandir la photo : {alt}'),
    more: tf('site.galerie.plus_photos', '+{n} photos'),
    seeAll: tf('site.galerie.voir_toutes', 'Voir les {total} photos en plein écran'),
    count: tf('site.galerie.nombre_photos', '{n} photos'),
    show: tf('site.galerie.afficher_photo', 'Afficher la photo {numero}'),
    choose: tf('site.galerie.choisir_une_photo', 'Choisir une photo'),
    previous: tf('site.galerie.precedente', 'Photo précédente'),
    next: tf('site.galerie.suivante', 'Photo suivante'),
    close: tf('site.galerie.fermer', 'Fermer'),
    lightbox: tf('site.galerie.plein_ecran', 'Photos en plein écran'),
    carousel: tf('site.galerie.carrousel', 'Galerie photo'),
    slide: tf('site.galerie.diapositive', 'Photo'),
    position: tf('site.galerie.position', 'Photo {index} sur {total}'),
    zoomIn: tf('site.galerie.zoomer', 'Zoomer'),
    zoomOut: tf('site.galerie.dezoomer', 'Dézoomer'),
    thumbnails: tf('site.galerie.miniatures', 'Miniatures'),
  };
  return <GalleryView photos={photos} label={label} layout={layout} fit={fit} labels={labels} className={className} />;
}
