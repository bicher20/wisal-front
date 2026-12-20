'use client';

import Image, { type ImageProps } from 'next/image';
import { useState, type ReactNode } from 'react';

/**
 * Image de carte (liste de résultats) avec repli : si la photo n'existe plus (annonce supprimée alors que la page
 * était en cache, fichier retiré), on affiche l'emplacement neutre de la carte au lieu d'une image cassée (parcours-20).
 */
export function CardImage({ fallback, ...props }: ImageProps & { fallback: ReactNode }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <>{fallback}</>;
  // eslint-disable-next-line jsx-a11y/alt-text -- alt transmis par l'appelant (décoratif dans les cartes)
  return <Image {...props} onError={() => setBroken(true)} />;
}
