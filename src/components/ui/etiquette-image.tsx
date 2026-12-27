'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { AUTRE_IMAGE, type Origine } from '@/lib/media/origine';

/** Sur une image de ma fiche que l'équipe a classée autrement qu'en photo : ce que c'est, et qu'elle n'est pas montrée sur le site. */
export function EtiquetteImage({ origine }: { origine?: Origine | undefined }) {
  const { t: tf, tm } = useDictionary();
  const nom = origine && AUTRE_IMAGE[origine];
  if (!nom) return null;
  return <span className="absolute inset-x-0 bottom-0 bg-card/95 px-2 py-1 text-sm font-semibold text-ink">{tf('site.image.non_affichee', '{image}, pas affichée sur le site', { image: tm(nom) })}</span>;
}
