import { msg, type Msg } from '@/lib/content/shared';

/** Origine d'une image de catalogue, rendue par l'API au titulaire de la fiche (valeurs : src/db/origine.ts de l'API). */
export type Origine = 'photo' | 'partenaire' | 'capture' | 'document' | 'illustration';

/** Seules les vraies photos sont montrées et comptées sur le site. Origine absente (API précédente) : photo. */
export const estVraiePhoto = (p: { origine?: Origine }): boolean => !p.origine || p.origine === 'photo' || p.origine === 'partenaire';

/** Pourquoi une image de ma fiche n'est pas montrée comme une photo. */
export const AUTRE_IMAGE: Partial<Record<Origine, Msg>> = {
  capture: msg('site.image.capture', 'Capture d’écran'),
  document: msg('site.image.document', 'Document'),
  illustration: msg('site.image.illustration', 'Illustration'),
};
