'use client';

import { useState, type ReactNode } from 'react';
import { VariantImage, type VariantImageProps } from './variant-image';

/**
 * Image de carte (liste de résultats) avec repli : si la photo n'existe plus (annonce supprimée alors que la page
 * était en cache, fichier retiré), on affiche l'emplacement neutre de la carte au lieu d'une image cassée (parcours-20).
 * `variants` (facultatif) : variantes de largeur de l'API, servies en srcset (voir VariantImage).
 */
export function CardImage({ fallback, ...props }: VariantImageProps & { fallback: ReactNode }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <>{fallback}</>;
  return <VariantImage {...props} onError={() => setBroken(true)} />;
}
