'use client';

import Lightbox from 'yet-another-react-lightbox';
import Counter from 'yet-another-react-lightbox/plugins/counter';
import Thumbnails from 'yet-another-react-lightbox/plugins/thumbnails';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/counter.css';
import 'yet-another-react-lightbox/plugins/thumbnails.css';
import { PHOTO_ABSENTE } from '@/components/ui/photo-absente';
import type { GallerySlide } from '@/lib/media/gallery';
import type { GalleryLabels } from './labels';

export type GalleryLightboxProps = {
  open: boolean;
  index: number;
  slides: GallerySlide[];
  labels: GalleryLabels;
  onClose: () => void;
  /** Appelé après l'animation de fermeture : le focus revient sur la vignette qui a ouvert la galerie. */
  onExited: () => void;
};

const NOTHING = () => null;
/** Photo absente du stockage : même repère neutre que dans la galerie (A05-9), diapositive et miniature. */
const missing = () => <span className="relative block aspect-[4/3] w-[min(80vw,40rem)] overflow-hidden rounded-[var(--radius)]">{PHOTO_ABSENTE}</span>;

/**
 * Plein écran (yet-another-react-lightbox, MIT) : flèches, Échap, balayage, zoom, compteur et miniatures.
 * Module chargé à la demande (next/dynamic) au premier clic : il ne pèse pas sur le chargement de la fiche.
 */
export default function GalleryLightbox({ open, index, slides, labels, onClose, onExited }: GalleryLightboxProps) {
  const many = slides.length > 1;
  return (
    <Lightbox
      open={open}
      close={onClose}
      index={index}
      slides={slides}
      plugins={many ? [Counter, Thumbnails, Zoom] : [Zoom]}
      carousel={{ finite: !many }}
      controller={{ closeOnBackdropClick: true }}
      // Une seule photo : ni flèches ni miniatures
      render={{ iconError: missing, ...(many ? {} : { buttonPrev: NOTHING, buttonNext: NOTHING }) }}
      thumbnails={{ width: 96, height: 72, border: 0, borderRadius: 12, gap: 8, padding: 0, vignette: false, imageFit: 'cover', showToggle: false }}
      counter={{ container: { style: { top: 0, bottom: 'unset' } } }}
      zoom={{ scrollToZoom: false }}
      on={{ exited: onExited }}
      labels={{
        Previous: labels.previous,
        Next: labels.next,
        Close: labels.close,
        Lightbox: labels.lightbox,
        Carousel: labels.carousel,
        'Photo gallery': labels.carousel,
        Slide: labels.slide,
        '{index} of {total}': labels.position,
        'Zoom in': labels.zoomIn,
        'Zoom out': labels.zoomOut,
        Thumbnails: labels.thumbnails,
      }}
    />
  );
}
